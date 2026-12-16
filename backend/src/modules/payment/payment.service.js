import { settleShare } from "../group/settlement.js";
import mongoose from "mongoose";
import { Payment } from "./payment.model.js";
import { Booking } from "../booking/booking.model.js";
import { getBookingById } from "../booking/booking.service.js";
import { Event } from "../event/models/eventModel.js";
import Show from "../event/models/show.js";
import ShowInventory from "../inventory/showInventory.model.js";
import { cacheInvalidationService } from "../event/cache/cacheInvalidation.service.js";
import { gateway, testKey, checkSignature, paymentError, refundPayment } from "./razorpay.js";

async function ownBooking(requester, id) {
  const booking = await getBookingById(id, requester);
  if (String(booking.userId) !== requester.id) throw paymentError("Access denied", 403);
  return booking;
}

export async function createOrder(requester, bookingId) {
  const booking = await ownBooking(requester, bookingId);
  const key = testKey();
  if (booking.status !== "pending" || !booking.holdUntil || booking.holdUntil <= new Date()) {
    throw paymentError("Seat hold expired. Select seats again.");
  }
  if (booking.groupId && await Payment.exists({ bookingId, status: 'success' })) throw paymentError('Your share is already paid.');
  const amount = Math.round(booking.totalAmount * 100);
  let orderId = booking.razorpayOrderId;
  if (!orderId) {
    const order = await gateway("orders", { amount, currency: "INR", receipt: booking.bookingRef });
    if (!order.id || order.amount !== amount || order.currency !== "INR") {
      throw paymentError("Invalid Razorpay order response", 502);
    }
    // Only the winning order is exposed if two checkout requests race.
    await Booking.updateOne({ _id: bookingId, status: "pending", razorpayOrderId: null },
      { $set: { razorpayOrderId: order.id, ...(booking.groupId && {groupCheckAt:new Date(Date.now()+45000)}) } });
    const current = await Booking.findOne({ _id: bookingId, status: "pending", holdUntil: { $gt: new Date() } });
    if (!current) throw paymentError("This checkout has expired");
    orderId = current.razorpayOrderId;
  }
  return { key, orderId, amount, currency: "INR" };
}

export async function processPayment(requester, payload) {
  const { bookingId, razorpay_order_id: orderId, razorpay_payment_id: id, razorpay_signature: signature } = payload;
  const booking = await ownBooking(requester, bookingId);
  if (!booking.razorpayOrderId || orderId !== booking.razorpayOrderId || !/^pay_[a-zA-Z0-9]+$/.test(id) ||
      !checkSignature(booking.razorpayOrderId + "|" + id, signature, process.env.RAZORPAY_KEY_SECRET?.trim())) {
    throw paymentError("Invalid Razorpay payment signature or order", 400);
  }
  return settle(booking, id);
}

async function settle(original, id) {
  const remote = await gateway("payments/" + id);
  if (remote.id !== id || remote.order_id !== original.razorpayOrderId ||
      remote.amount !== Math.round(original.totalAmount * 100) || remote.currency !== "INR") {
    throw paymentError("Payment does not match this order", 400);
  }
  if (remote.status !== "captured" || !remote.captured || remote.amount_refunded > 0) {
    throw paymentError("Payment is not captured. Check payment status before retrying.");
  }
  if (original.groupId) {
    const share = await settleShare(original, remote);
    if (share.payment.status !== "success") throw paymentError("Group checkout closed. A refund was requested.");
    if (share.booking.status === "confirmed") await cacheInvalidationService.invalidateEventCache(original.eventId);
    return share;
  }
  const result = await mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findById(original._id).session(session);
    const existing = await Payment.findOne({ transactionReference: id }).session(session);
    if (existing) return { booking, payment: existing };
    const now = new Date();
    const seatFilter = {
      bookingId: booking._id, showId: booking.showId, seatId: { $in: booking.seatIds },
      status: "HELD", heldByUserId: booking.userId, holdUntil: { $gt: now },
    };
    const available = booking.status === "pending" && booking.holdUntil > now &&
      await Show.exists({ _id: booking.showId, eventId: booking.eventId, status: "SCHEDULED", startTime: { $gt: now } }).session(session) &&
      await ShowInventory.countDocuments(seatFilter).session(session) === booking.seatIds.length;
    const payment = new Payment({
      bookingId: booking._id, userId: booking.userId, amount: booking.totalAmount,
      method: remote.method, transactionReference: id, status: available ? "success" : "refund_pending",
    });
    if (available) {
      const seats = await ShowInventory.updateMany(seatFilter, {
        $set: { status: "BOOKED", holdUntil: null, heldByUserId: null }, $inc: { version: 1 },
      }, { session });
      if (seats.modifiedCount !== booking.seatIds.length) throw paymentError("Seat hold changed. Retry verification.");
      booking.status = "confirmed";
      booking.bookedAt = now;
      await Event.updateOne({ _id: booking.eventId }, { $inc: { ticketCountBooked: booking.seatIds.length } }, { session });
    } else if (booking.status === "pending") {
      booking.status = "cancelled";
    }
    await booking.save({ session });
    await payment.save({ session });
    return { booking, payment };
  });
  if (result.payment.status === "refund_pending" && !result.payment.refundId) {
    const refund = await refundPayment(result.payment);
    await Payment.updateOne({ _id: result.payment._id }, { $set: refund });
    result.payment.set(refund);
  }
  await cacheInvalidationService.invalidateEventCache(original.eventId);
  if (result.payment.status !== "success") throw paymentError("Seat hold expired. A refund was requested.");
  return result;
}

// Recovery for a closed browser or a checkout response that never reached the API.
export async function syncOrder(requester, bookingId) {
  const booking = await ownBooking(requester, bookingId);
  if (!booking.razorpayOrderId) throw paymentError("This booking has no Razorpay order");
  const list = await gateway("orders/" + booking.razorpayOrderId + "/payments");
  const captured = list.items?.find(item => item.status === "captured");
  if (!captured) throw paymentError("No captured payment found yet.");
  return settle(booking, captured.id);
}

export async function webhook(req, res) {
  if (!checkSignature(req.body, req.get("X-Razorpay-Signature"), process.env.RAZORPAY_WEBHOOK_SECRET)) {
    throw paymentError("Invalid webhook signature", 400);
  }
  const { event, payload } = JSON.parse(req.body.toString("utf8"));
  if (event === "payment.captured") {
    const { order_id, id } = payload.payment.entity;
    const booking = order_id && await Booking.findOne({ razorpayOrderId: order_id });
    if (booking) {
      try {
        await settle(booking, id);
      } catch (error) {
        if (!await Payment.exists({ transactionReference: id, refundId: { $exists: true } })) throw error;
      }
    }
  } else if (event === "refund.processed" || event === "refund.failed") {
    const refund = payload.refund.entity;
    await Payment.updateOne({ transactionReference: refund.payment_id, refundId: refund.id, status: "refund_pending" },
      { $set: { status: event === "refund.processed" ? "refunded" : "failed" } });
  }
  res.json({ success: true });
}

export async function listAllPayments() {
  return Payment.find({}).populate("bookingId", "bookingRef eventTitle totalAmount status")
    .sort({ createdAt: -1 }).lean();
}

export async function listUserPayments(userId) {
  return Payment.find({ userId }).sort({ createdAt: -1 }).lean();
}
