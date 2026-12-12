import crypto from "node:crypto";
import mongoose from "mongoose";
import { Booking } from "./booking.model.js";
import { BookingSeat } from "./bookingSeat.model.js";
import { Event } from "../event/models/eventModel.js";
import Show from "../event/models/show.js";
import ShowInventory from "../inventory/showInventory.model.js";
import * as showInventoryRepository from "../inventory/showInventory.repository.js";

const PROMO_RATES = {
  CINE2026: 15,
  ORANGE15: 15,
  VIP50: 25,
};

const CONVENIENCE_FEE = 4.5;

function makeError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function generateBookingRef() {
  return `CINE-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function createBooking(userId, payload) {
  const {
    eventId,
    showId,
    seatIds = [],
    seatLabels = [],
    foodAddons = [],
    promoCode = "",
    venueName = "",
    showDateLabel = "",
    showTimeLabel = "",
    format = "2D",
    itemType = "movie",
  } = payload;

  if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
    throw makeError("Valid eventId is required", 400);
  }

  const event = await Event.findById(eventId).lean();
  if (!event) {
    throw makeError("Event not found", 404);
  }

  let show = null;
  if (showId) {
    if (!mongoose.Types.ObjectId.isValid(showId)) {
      throw makeError("Invalid showId", 400);
    }
    show = await Show.findById(showId).lean();
    if (!show) {
      throw makeError("Show not found", 404);
    }
    if (show.status === "CANCELLED") {
      throw makeError("This show has been cancelled", 409);
    }
  }

  const validSeatIds = Array.isArray(seatIds)
    ? seatIds.filter((id) => mongoose.Types.ObjectId.isValid(id))
    : [];

  let resolvedSeatLabels = Array.isArray(seatLabels)
    ? seatLabels.map((l) => String(l).trim()).filter(Boolean)
    : [];
  let seatTotal = 0;
  let inventoryRecords = [];

  if (show && validSeatIds.length > 0) {
    await showInventoryRepository.releaseExpiredHolds(show._id);
    inventoryRecords = await ShowInventory.find({
      showId: show._id,
      seatId: { $in: validSeatIds },
    }).populate("seatId");

    if (inventoryRecords.length !== validSeatIds.length) {
      throw makeError("One or more selected seats do not exist for this show", 404);
    }

    const unavailable = inventoryRecords.filter((inv) => inv.status === "BOOKED");
    if (unavailable.length > 0) {
      throw makeError("One or more selected seats are already booked", 409);
    }

    // Hold seats if still AVAILABLE so they belong to this pending checkout
    const availableIds = inventoryRecords
      .filter((inv) => inv.status === "AVAILABLE")
      .map((inv) => inv.seatId._id);

    if (availableIds.length > 0) {
      await ShowInventory.updateMany(
        {
          showId: show._id,
          seatId: { $in: availableIds },
          status: "AVAILABLE",
        },
        {
          $set: {
            status: "HELD",
            holdUntil: new Date(Date.now() + 10 * 60 * 1000),
            heldByUserId: userId,
          },
          $inc: { version: 1 },
        }
      );
    }

    resolvedSeatLabels = inventoryRecords.map(
      (inv) => `${inv.seatId.rowLabel}${inv.seatId.seatNumber}`
    );

    const basePrice = Number(show.price || event.basePrice || 24);
    seatTotal = inventoryRecords.reduce((sum, inv) => {
      const multiplier = inv.seatId?.seatType === "PREMIUM" ? 1.5 : 1;
      return sum + Math.round(basePrice * multiplier * 100) / 100;
    }, 0);
  } else {
    const unitPrice = Number(show?.price ?? event.basePrice ?? 24);
    const qty = Math.max(1, resolvedSeatLabels.length || 1);
    if (resolvedSeatLabels.length === 0) {
      resolvedSeatLabels = ["PASS-1"];
    }
    seatTotal = Math.round(unitPrice * qty * 100) / 100;
  }

  const sanitizedAddons = Array.isArray(foodAddons)
    ? foodAddons
        .filter((a) => a && Number(a.quantity) > 0 && Number(a.price) >= 0)
        .map((a) => ({
          id: String(a.id || ""),
          name: String(a.name || "Snack"),
          price: Number(a.price),
          quantity: Number(a.quantity),
        }))
    : [];

  const addonsTotal = sanitizedAddons.reduce(
    (sum, a) => sum + a.price * a.quantity,
    0
  );

  const subtotal = Math.round((seatTotal + addonsTotal) * 100) / 100;
  const normalizedPromo = String(promoCode || "").trim().toUpperCase();
  const discountRate = PROMO_RATES[normalizedPromo] || 0;
  const discountAmount = Math.round(((subtotal * discountRate) / 100) * 100) / 100;
  const totalAmount = Math.max(
    0,
    Math.round((subtotal - discountAmount + CONVENIENCE_FEE) * 100) / 100
  );

  const booking = await Booking.create({
    userId,
    showId: show?._id || null,
    eventId: event._id,
    bookingRef: generateBookingRef(),
    itemType: event.category === "movies" ? "movie" : itemType,
    eventTitle: event.title,
    eventPoster: event.posterUrl,
    venueName: venueName || event.hostname || "CINESTHETIC Venue",
    showDateLabel: showDateLabel || "Upcoming",
    showTimeLabel:
      showTimeLabel ||
      (show?.startTime
        ? new Date(show.startTime).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "Standard Entry"),
    format: show?.format || format || "2D",
    seatIds: validSeatIds,
    seatLabels: resolvedSeatLabels,
    foodAddons: sanitizedAddons,
    promoCode: discountRate > 0 ? normalizedPromo : "",
    discountAmount,
    convenienceFee: CONVENIENCE_FEE,
    subtotal,
    totalAmount,
    status: "pending",
    bookedAt: new Date(),
  });

  if (inventoryRecords.length > 0) {
    await BookingSeat.insertMany(
      inventoryRecords.map((inv) => ({
        bookingId: booking._id,
        inventoryId: inv._id,
        seatId: inv.seatId._id,
        label: `${inv.seatId.rowLabel}${inv.seatId.seatNumber}`,
      }))
    );
  }

  return booking.toObject();
}

export async function getUserBookings(userId) {
  return Booking.find({ userId }).sort({ createdAt: -1 }).lean();
}

export async function getAllBookings() {
  return Booking.find({})
    .populate("userId", "fullName email role")
    .sort({ createdAt: -1 })
    .lean();
}

export async function getBookingById(bookingId, requester) {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw makeError("Invalid booking ID", 400);
  }
  const booking = await Booking.findById(bookingId).lean();
  if (!booking) {
    throw makeError("Booking not found", 404);
  }
  if (
    requester.role !== "admin" &&
    String(booking.userId) !== String(requester.id)
  ) {
    throw makeError("Access denied for this booking", 403);
  }
  return booking;
}

export async function cancelBooking(bookingId, requester) {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw makeError("Invalid booking ID", 400);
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
    return booking.toObject();
  }

  if (booking.showId && booking.seatIds?.length > 0) {
    await ShowInventory.updateMany(
      {
        showId: booking.showId,
        seatId: { $in: booking.seatIds },
      },
      {
        $set: { status: "AVAILABLE", holdUntil: null, heldByUserId: null },
        $inc: { version: 1 },
      }
    );
  }

  booking.status = "cancelled";
  await booking.save();
  return booking.toObject();
}
