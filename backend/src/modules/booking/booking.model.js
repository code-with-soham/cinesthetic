import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    showId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Show",
      default: null,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    holdUntil: Date,
    groupCheckAt: { type: Date, index: true, sparse: true, select: false },
    groupId: { type: mongoose.Schema.Types.ObjectId, index: true, sparse: true },
    razorpayOrderId: { type: String, unique: true, sparse: true },
    bookingRef: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    itemType: {
      type: String,
      enum: ["movie", "event"],
      default: "movie",
    },
    eventTitle: { type: String, required: true },
    eventPoster: { type: String, default: "" },
    venueName: { type: String, default: "" },
    hallName: String,
    showDateLabel: { type: String, default: "" },
    showTimeLabel: { type: String, default: "" },
    format: { type: String, default: "2D" },
    seatIds: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    seatLabels: {
      type: [String],
      default: [],
    },
    foodAddons: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    promoCode: { type: String, default: "" },
    discountAmount: { type: Number, default: 0 },
    convenienceFee: { type: Number, default: 4.5 },
    subtotal: { type: Number, required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled"],
      default: "pending",
      required: true,
    },
    bookedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Booking = mongoose.model("Booking", bookingSchema);
