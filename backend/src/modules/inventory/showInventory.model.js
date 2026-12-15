import mongoose from "mongoose";

const showInventorySchema = new mongoose.Schema(
  {
    showId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Show",
      required: true,
    },
    seatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Seat",
      required: true,
    },
    status: {
      type: String,
      enum: ["AVAILABLE", "HELD", "BOOKED"],
      default: "AVAILABLE",
      required: true,
    },
    holdUntil: {
      type: Date,
      default: null,
    },
    heldByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      select: false,
      default: null,
    },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", default: null, select: false },
    version: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

showInventorySchema.index({ showId: 1, seatId: 1 }, { unique: true });

const ShowInventory = mongoose.model("ShowInventory", showInventorySchema);

export default ShowInventory;
