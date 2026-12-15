import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      required: true,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    isActive: { type: Boolean, default: true },
    lastLogin: Date,
    emailVerifiedAt: Date,
    googleOnly: { type: Boolean, default: false },
    googleId: { type: String, unique: true, sparse: true },
    refreshToken: { type: String, select: false },
    tokenVersion: { type: Number, default: 0 },
    savedItemIds: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    _id: String(this._id),
    id: String(this._id),
    isActive: this.isActive,
    lastLogin: this.lastLogin,
    fullName: this.fullName,
    email: this.email,
    role: this.role,
    googleOnly: this.googleOnly,
    phone: this.phone || "",
    savedItemIds: this.savedItemIds || [],
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model("User", userSchema);
