import crypto from "node:crypto";
import mongoose from "mongoose";
import { Booking } from "./booking.model.js";
import { BookingSeat } from "./bookingSeat.model.js";
import { Payment } from "../payment/payment.model.js";
import { refundPayment } from "../payment/razorpay.js";
import { Event } from "../event/models/eventModel.js";
import { Venue } from "../event/models/venue.js";
import Hall from "../hall/hall.model.js";
import Show from "../event/models/show.js";
import ShowInventory from "../inventory/showInventory.model.js";
import { cacheInvalidationService } from "../event/cache/cacheInvalidation.service.js";

const PROMO_RATES = { CINE2026: 15, ORANGE15: 15, VIP50: 25 };


function fail(message, statusCode = 400) {
  throw Object.assign(new Error(message), { statusCode });
}

function priceAddons(addons, menu = []) {
  const prices = new Map(menu.map(({ id, name, price }) => [id, { name, price }]));
  if (!Array.isArray(addons) || addons.length > prices.size) fail("Invalid food selection");
  const seen = new Set();
  return addons.map(item => {
    const { id, quantity } = item ?? {};
    if (!prices.has(id) || seen.has(id) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
      fail("Invalid food selection");
    }
    seen.add(id);
    return { id, quantity, ...prices.get(id) };
  });
}

export async function createBooking(userId, payload, group = null) {
  const { eventId, showId, seatIds, foodAddons = [], promoCode = "" } = payload;
  if (![eventId, showId].every(mongoose.isObjectIdOrHexString)) fail("Valid event and show IDs are required");
  if (!Array.isArray(seatIds) || !seatIds.length || new Set(seatIds).size !== seatIds.length ||
      !seatIds.every(mongoose.isObjectIdOrHexString)) fail("Select valid, distinct seats");
  const promo = String(promoCode).trim().toUpperCase();
  const rate = PROMO_RATES[promo] || 0;
  if (promo && !rate) fail("Invalid promotional code");

  const write = async (session) => {
    const now = new Date();
    const show = await Show.findOne({ _id: showId, eventId, status: "SCHEDULED", startTime: { $gt: now } }).session(session);
    if (!show) fail("Select an upcoming show for this event", 409);
    const event = await Event.findOne({ _id: eventId, status: "active" }).session(session);
    const hall = await Hall.findById(show.hallId).session(session);
    const venue = hall && await Venue.findOne({ _id: hall.venueId, status: "active" }).session(session);
    if (!event || !venue) fail("Event or venue unavailable", 409);

    const addons = priceAddons(foodAddons, venue.menu);
    const filter = {
      showId, seatId: { $in: seatIds }, status: "HELD", heldByUserId: userId,
      bookingId: null, holdUntil: { $gt: now },
    };
    const records = await ShowInventory.find(filter).session(session).populate("seatId");
    if (records.length !== seatIds.length || records.some(r => !r.seatId)) {
      fail("These seats are no longer held for you. Select seats again.", 409);
    }
    const base = Math.round(show.price * 100);
    const tickets = records.reduce((sum, r) =>
      sum + (r.seatId.seatType === "PREMIUM" ? Math.round(base * 1.5) : base), 0);
    const subtotal = tickets + addons.reduce((sum, a) => sum + a.quantity * a.price * 100, 0);
    const discount = Math.round(subtotal * rate / 100);
    const totalAmount = (subtotal - discount + 450) / 100;
    if (payload.expectedTotal !== undefined && payload.expectedTotal !== totalAmount) {
      fail("The price has changed. Refresh the schedule and try again.", 409);
    }
    const labels = records.map(({ seatId }) => seatId.rowLabel + seatId.seatNumber);
    const timeZone = "Asia/Kolkata";
    const booking = new Booking({
      groupId: group?.id, userId, showId, eventId, seatIds: records.map(r => r.seatId._id), seatLabels: labels,
      holdUntil: new Date(Math.min(show.startTime, ...records.map(r => r.holdUntil))),
      bookingRef: "CINE-" + crypto.randomBytes(8).toString("hex").toUpperCase(),
      itemType: event.category === "movies" ? "movie" : "event",
      eventTitle: event.title, eventPoster: event.posterUrl,
      venueName: venue.name + ", " + venue.city, hallName: hall.name,
      showDateLabel: show.startTime.toLocaleDateString("en-IN", { timeZone, dateStyle: "medium" }),
      showTimeLabel: show.startTime.toLocaleTimeString("en-IN", { timeZone, timeStyle: "short" }),
      format: show.format, foodAddons: addons, promoCode: promo,
      discountAmount: discount / 100, convenienceFee: 4.5, subtotal: subtotal / 100, totalAmount,
    });
    const claimed = await ShowInventory.updateMany(filter, { $set: { bookingId: booking._id } }, { session });
    if (claimed.modifiedCount !== seatIds.length) fail("Seats changed. Please select again.", 409);
    await booking.save({ session });
    await BookingSeat.insertMany(records.map((r, index) => ({
      bookingId: booking._id, inventoryId: r._id, seatId: r.seatId._id, label: labels[index],
    })), { session });
    return booking.toObject();
  };
  return group ? write(group.session) : mongoose.connection.transaction(write);
}

async function expirePending(filter) {
  await Booking.updateMany({ ...filter, groupId: null, status: "pending", holdUntil: { $lte: new Date() } },
    { $set: { status: "cancelled" } });
}

export async function getUserBookings(userId) {
  await expirePending({ userId });
  return Booking.find({ userId }).sort({ createdAt: -1 }).lean();
}

export async function getAllBookings() {
  await expirePending({});
  return Booking.find({}).populate("userId", "fullName email role").sort({ createdAt: -1 }).lean();
}

export async function getBookingById(bookingId, requester) {
  if (!mongoose.isObjectIdOrHexString(bookingId)) fail("Invalid booking ID");
  const booking = await Booking.findById(bookingId).lean();
  if (!booking) fail("Booking not found", 404);
  if (requester.role !== "admin" && String(booking.userId) !== requester.id) fail("Access denied", 403);
  return booking;
}

export async function cancelBooking(bookingId, requester) {
  const original = await getBookingById(bookingId, requester);
  if (original.status === "cancelled") return original;
  if (original.groupId && original.status === "pending") {
    const { cancelGroup } = await import("../group/settlement.js");
    await cancelGroup(original.groupId);
    return getBookingById(bookingId, requester);
  }
  const paid = original.status === "confirmed";
  // Keep external requests outside the retriable transaction. Retries use the same refund key.
  const payment = paid && await Payment.findOne({ bookingId, status: "success" });
  if (paid && !payment) fail("Payment record missing. Contact support.", 409);
  const refund = paid && await refundPayment(payment);
  const result = await mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findById(bookingId).session(session);
    if (booking.status === "cancelled") return booking.toObject();
    if (booking.status !== original.status) fail("Booking changed. Refresh before cancelling.", 409);
    await ShowInventory.updateMany({ bookingId, showId: booking.showId }, {
      $set: { status: "AVAILABLE", holdUntil: null, heldByUserId: null, bookingId: null },
      $inc: { version: 1 },
    }, { session });
    if (paid) {
      await Payment.updateOne({ _id: payment._id }, { $set: refund }, { session });
      await Event.updateOne({ _id: booking.eventId, ticketCountBooked: { $gte: booking.seatIds.length } },
        { $inc: { ticketCountBooked: -booking.seatIds.length } }, { session });
    }
    booking.status = "cancelled";
    await booking.save({ session });
    return booking.toObject();
  });
  if (paid) await cacheInvalidationService.invalidateEventCache(original.eventId);
  return result;
}
