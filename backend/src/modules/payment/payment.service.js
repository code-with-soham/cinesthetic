import crypto from "node:crypto";
import mongoose from "mongoose";
import { Payment } from "./payment.model.js";
import { Booking } from "../booking/booking.model.js";
import { Event } from "../event/models/eventModel.js";
import * as showInventoryRepository from "../inventory/showInventory.repository.js";

const ALLOWED_METHODS = new Set(["upi", "card", "netbanking", "wallet"]);

function makeError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export async function processPayment(requester, { bookingId, method = "upi" }) {
  if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
    throw makeError("Valid bookingId is required", 400);
  }
  const normalizedMethod = String(method).toLowerCase();
  if (!ALLOWED_METHODS.has(normalizedMethod)) {
    throw makeError("Payment method must be upi, card, netbanking, or wallet", 400);
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw makeError("Booking not found", 404);
  }
  if (
    requester.role !== "admin" &&
    String(booking.userId) !== String(requester.id)
  ) {
    throw makeError("Access denied for this booking", 403);
  }
  if (booking.status === "cancelled") {
    throw makeError("Cancelled bookings cannot be paid", 409);
  }
  if (booking.status === "confirmed") {
    const existingPayment = await Payment.findOne({ bookingId: booking._id }).lean();
    return { booking: booking.toObject(), payment: existingPayment };
  }

  if (booking.showId && booking.seatIds?.length > 0) {
    const result = await showInventoryRepository.bookSeats(
      booking.showId,
      booking.seatIds
    );
    if (result.modifiedCount !== booking.seatIds.length) {
      throw makeError("One or more seats are no longer available for booking", 409);
    }
  }

  booking.status = "confirmed";
  booking.bookedAt = new Date();
  await booking.save();

  await Event.findByIdAndUpdate(booking.eventId, {
    $inc: { ticketCountBooked: Math.max(1, booking.seatLabels?.length || 1) },
  });

  const transactionReference = `TXN-${Date.now()}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;

  const payment = await Payment.create({
    bookingId: booking._id,
    userId: booking.userId,
    amount: booking.totalAmount,
    method: normalizedMethod,
    status: "success",
    transactionReference,
    paidAt: new Date(),
  });

  return {
    booking: booking.toObject(),
    payment: payment.toObject(),
  };
}

export async function listAllPayments() {
  return Payment.find({})
    .populate("bookingId", "bookingRef eventTitle totalAmount status")
    .sort({ createdAt: -1 })
    .lean();
}

export async function listUserPayments(userId) {
  return Payment.find({ userId }).sort({ createdAt: -1 }).lean();
}
