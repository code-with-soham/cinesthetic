import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    method: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["success", "failed", "refund_pending", "refunded"],
      default: "success",
      required: true,
    },
    refundId: String,
    groupId: {type: mongoose.Schema.Types.ObjectId, sparse:true, index:true},
    transactionReference: {
      type: String,
      required: true,
      unique: true,
    },
    paidAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Payment = mongoose.model("Payment", paymentSchema);
