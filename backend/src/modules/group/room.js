import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';

const Id = mongoose.Schema.Types.ObjectId;
const schema = new mongoose.Schema(
  {
    code: { type: String, unique: true, default: () => randomBytes(18).toString('base64url') },
    eventId: { type: Id, required: true },
    title: String,
    poster: String,
    stage: { type: String, enum: ['planning', 'checkout', 'confirmed', 'cancelled'], default: 'planning' },
    members: [
      {
        _id: false,
        userId: Id,
        name: String,
        vote: Id,
        budget: Number,
        bookingId: Id,
        seat: String,
        paid: Boolean,
      },
    ],
    settlementRevision: { type: Number, default: 0 },
    showId: Id,
    venue: String,
    start: Date,
    amount: Number,
    deadline: Date,
    expires: { type: Date, default: () => new Date(Date.now() + 86400000) },
    purgeAt: Date,
  },
  { timestamps: true, optimisticConcurrency: true },
);
schema.index({ 'members.userId': 1, updatedAt: -1 });
schema.index({ stage: 1, deadline: 1 });
schema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });
export const Room = mongoose.model('GroupRoom', schema);
export const memberOf = (room, id) => room.members.find((m) => String(m.userId) === String(id));
export const fail = (message, statusCode = 409) => {
  throw Object.assign(new Error(message), { statusCode });
};
