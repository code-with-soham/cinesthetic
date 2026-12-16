import mongoose from 'mongoose';
import { Room, memberOf, fail } from './room.js';
import { Booking } from '../booking/booking.model.js';
import { Payment } from '../payment/payment.model.js';
import { refundPayment } from '../payment/razorpay.js';
import ShowInventory from '../inventory/showInventory.model.js';
import Show from '../event/models/show.js';
import { Event } from '../event/models/eventModel.js';

async function close(room, session) {
  const ids = room.members.map((m) => m.bookingId);
  await ShowInventory.updateMany(
    { bookingId: { $in: ids }, status: 'HELD' },
    {
      $set: { status: 'AVAILABLE', heldByUserId: null, holdUntil: null, bookingId: null },
      $inc: { version: 1 },
    },
    { session },
  );
  await Booking.updateMany(
    { groupId: room._id, status: 'pending' },
    { $set: { status: 'cancelled' } },
    { session },
  );
  await Payment.updateMany(
    { groupId: room._id, status: 'success' },
    { $set: { status: 'refund_pending' } },
    { session },
  );
  room.stage = 'cancelled';
  await room.save({ session });
}

export async function cancelGroup(groupId, expiredOnly = false) {
  await mongoose.connection.transaction(async (session) => {
    const room = await Room.findById(groupId).session(session);
    if (!room || room.stage === 'cancelled') return;
    if (expiredOnly && (room.stage !== 'checkout' || room.deadline > new Date())) return;
    if (room.stage !== 'checkout') fail('Checkout has already ended. Refresh your tickets.');
    await close(room, session);
  });
  await retryRefunds(groupId);
}

// A single room write serializes concurrent callbacks. The last verified share
// commits every seat in the same transaction, or queues every captured refund.
export async function settleShare(original, remote) {
  const result = await mongoose.connection.transaction(async (session) => {
    const room = await Room.findById(original.groupId).session(session);
    const booking = await Booking.findById(original._id).session(session);
    const who = room && memberOf(room, booking.userId);
    if (!who?.bookingId?.equals(booking._id)) fail('Group booking mismatch');
    const prior = await Payment.findOne({ transactionReference: remote.id }).session(session);
    if (prior) {
      if (!prior.bookingId.equals(booking._id)) fail('Payment belongs to another booking.');
      return { booking, payment: prior };
    }
    const eligible = room.stage === 'checkout' && !who.paid && booking.status === 'pending';
    const payment = new Payment({
      bookingId: booking._id,
      userId: booking.userId,
      groupId: room._id,
      amount: booking.totalAmount,
      method: remote.method,
      transactionReference: remote.id,
      status: eligible ? 'success' : 'refund_pending',
    });
    // Touch the room before inserting the payment, even for simultaneous duplicate callbacks.
    await Room.updateOne({ _id: room._id }, { $inc: { settlementRevision: 1 } }, { session });
    await payment.save({ session });
    await Booking.updateOne({ _id: booking._id }, { $unset: { groupCheckAt: 1 } }, { session });
    if (!eligible) return { booking, payment };
    who.paid = true;
    const now = new Date();
    const filter = {
      showId: room.showId,
      status: 'HELD',
      holdUntil: { $gt: now },
      $or: room.members.map((m) => ({ bookingId: m.bookingId, heldByUserId: m.userId })),
    };
    const n = room.members.length;
    if (
      room.deadline <= now ||
      !(await Show.exists({
        _id: room.showId,
        eventId: room.eventId,
        status: 'SCHEDULED',
        startTime: { $gt: now },
      }).session(session)) ||
      (await ShowInventory.countDocuments(filter).session(session)) !== n
    ) {
      await close(room, session);
      payment.status = 'refund_pending';
      booking.status = 'cancelled';
      return { booking, payment };
    }
    if (room.members.every((m) => m.paid)) {
      const held = await ShowInventory.updateMany(
        filter,
        { $set: { status: 'BOOKED', heldByUserId: null, holdUntil: null }, $inc: { version: 1 } },
        { session },
      );
      const booked = await Booking.updateMany(
        { groupId: room._id, status: 'pending' },
        { $set: { status: 'confirmed', bookedAt: now } },
        { session },
      );
      if (held.modifiedCount !== n || booked.modifiedCount !== n)
        fail('The group changed. Check payment status.');
      await Event.updateOne({ _id: room.eventId }, { $inc: { ticketCountBooked: n } }, { session });
      room.stage = 'confirmed';
      booking.status = 'confirmed';
      booking.bookedAt = now;
    }
    await room.save({ session });
    return { booking, payment };
  });
  if (result.payment.status === 'refund_pending') await retryRefunds(original.groupId);
  return result;
}

export async function retryRefunds(groupId) {
  const pending = await Payment.find({
    groupId: groupId || { $exists: true },
    status: 'refund_pending',
    refundId: null,
  })
    .sort({ updatedAt: 1 })
    .limit(16);
  for (const payment of pending) {
    try {
      const refund = await refundPayment(payment);
      await Payment.updateOne({ _id: payment._id, refundId: null }, { $set: refund });
    } catch {
      // Leave durable work pending if the gateway cannot be reached.
      await Payment.updateOne(
        { _id: payment._id },
        { $currentDate: { updatedAt: true } },
        { timestamps: false },
      );
      console.warn('Group refund awaiting retry', String(payment._id));
    }
  }
}
