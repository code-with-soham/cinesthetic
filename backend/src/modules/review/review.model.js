import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    itemId: {
      type: String,
      required: true,
      index: true,
    },
    itemType: {
      type: String,
      enum: ["movie", "event"],
      required: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      trim: true,
      default: "",
      maxlength: 600,
    },
    helpfulCount: {
      type: Number,
      default: 0,
    },
    helpfulByUserIds: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

reviewSchema.index({ itemId: 1, userId: 1 }, { unique: true });

export const Review = mongoose.model("Review", reviewSchema);
