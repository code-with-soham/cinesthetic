import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import { authenticate } from '../../middleware/auth.middleware.js';
import { Room, memberOf, fail } from './room.js';
import { recommend } from './suggest.js';
import { cancelGroup } from './settlement.js';
import { createBooking } from '../booking/booking.service.js';
import { Booking } from '../booking/booking.model.js';
import { Payment } from '../payment/payment.model.js';
import { testKey } from '../payment/razorpay.js';
import { holdSeats } from '../inventory/showInventory.repository.js';
import Show from '../event/models/show.js';
import { Event } from '../event/models/eventModel.js';

const router = Router();
const userInfo = (user) => ({ userId: user.id, name: user.fullName.split(' ')[0].slice(0, 32) });
const valid = mongoose.isObjectIdOrHexString;
router.use(authenticate, (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  if (req.user.role !== 'user') fail('Use a customer account to join a group.', 403);
  next();
});
const limited = rateLimit({
  windowMs: 60000,
  limit: 30,
  keyGenerator: (req) => req.user.id,
  message: { message: 'Please wait before changing the group again.' },
});
async function slots(room) {
  const shows = await Show.find({
    eventId: room.eventId,
    status: 'SCHEDULED',
    startTime: { $gt: new Date() },
  })
    .sort({ startTime: 1 })
    .populate({ path: 'hallId', populate: { path: 'venueId' } })
    .lean();
  return shows
    .filter((s) => s.hallId?.venueId?.status === 'active')
    .map((s) => ({
      id: String(s._id),
      venue: s.hallId.venueId.name + ', ' + s.hallId.venueId.city,
      hall: s.hallId.name,
      start: s.startTime,
      format: s.format,
      price: s.price,
      votes: room.members.filter((m) => m.vote?.equals(s._id)).length,
    }));
}
function summary(r) {
  return {
    code: r.code,
    title: r.title,
    poster: r.poster,
    stage: r.stage,
    count: r.members.length,
    expires: r.expires,
    deadline: r.deadline,
    venue: r.venue,
    start: r.start,
    amount: r.amount,
    revision: r.__v,
  };
}
async function present(room, id) {
  const me = memberOf(room, id);
  const data = summary(room);
  if (!me) {
    if (room.stage !== 'planning') fail('This invitation is closed.', 403);
    return { title: data.title, poster: data.poster, count: data.count, stage: data.stage, joined: false };
  }
  const booking = me.bookingId && (await Booking.findById(me.bookingId).lean());
  const payment =
    booking && (await Payment.findOne({ bookingId: booking._id }).sort({ createdAt: 1 }).lean());
  return {
    ...data,
    joined: true,
    host: room.members[0] === me,
    members: room.members.map((m, i) => ({
      name: m.name,
      me: m === me,
      host: i === 0,
      ready: !!m.vote,
      seat: m.seat,
      paid: !!m.paid,
    })),
    vote: me.vote,
    budget: me.budget,
    bookingId: me.bookingId,
    bookingStatus: booking?.status,
    paymentStatus: payment?.status,
    hasOrder: !!booking?.razorpayOrderId,
    shows: room.stage === 'planning' ? await slots(room) : [],
  };
}
router.get('/', async (req, res) => {
  const rooms = await Room.find({
    'members.userId': req.user.id,
    $or: [
      { stage: 'checkout' },
      { stage: 'planning', expires: { $gt: new Date() } },
      { stage: { $in: ['confirmed', 'cancelled'] }, updatedAt: { $gt: new Date(Date.now() - 86400000) } },
    ],
  })
    .sort({ updatedAt: -1 })
    .limit(20);
  res.json({ data: rooms.map(summary) });
});
router.post('/', limited, async (req, res) => {
  const id = req.body?.eventId;
  if (!valid(id)) fail('Select an event.', 400);
  const event = await Event.findOne({ _id: id, status: 'active' });
  if (!event || !(await Show.exists({ eventId: id, status: 'SCHEDULED', startTime: { $gt: new Date() } })))
    fail('No upcoming shows.');
  const room = await Room.create({
    eventId: id,
    title: event.title,
    poster: event.posterUrl,
    members: [userInfo(req.user)],
    purgeAt: new Date(Date.now() + 86400000),
  });
  res.status(201).json({ data: await present(room, req.user.id) });
});
async function read(code) {
  const room = await Room.findOne({ code });
  if (!room || (room.stage === 'planning' && room.expires <= new Date()))
    fail('This invitation has expired or is unavailable.', 404);
  if (room.stage === 'checkout' && room.deadline <= new Date()) {
    await cancelGroup(room._id, true);
    return Room.findById(room._id);
  }
  return room;
}
router.get('/:code', async (req, res) =>
  res.json({ data: await present(await read(req.params.code), req.user.id) }),
);

async function lock(room, body) {
  testKey();
  const block = await recommend(room, await slots(room));
  if (
    !block ||
    body.revision !== room.__v ||
    body.showId !== block.show.id ||
    body.amount !== block.amount ||
    JSON.stringify(body.seats) !== JSON.stringify(block.seats.map((s) => s.id))
  )
    fail('The room or seats changed. Find seats again.');
  const { show, amount, seats } = block;
  await mongoose.connection.transaction(async (session) => {
    const fresh = await Room.findOne({
      _id: room._id,
      __v: room.__v,
      stage: 'planning',
      expires: { $gt: new Date() },
    }).session(session);
    if (!fresh) fail('Your group changed. Review the votes again.');
    const deadline = new Date(Math.min(Date.now() + 300000, +new Date(show.start)));
    if (deadline.getTime() - Date.now() < 30000) fail('This show starts too soon. Choose a later one.');
    Object.assign(fresh, {
      stage: 'checkout',
      showId: show.id,
      venue: show.venue,
      start: show.start,
      deadline,
      amount,
      purgeAt: undefined,
    });
    for (const [index, m] of fresh.members.entries()) {
      const seatIds = [seats[index].id];
      const claim = await holdSeats(show.id, seatIds, deadline, session, m.userId);
      if (claim.modifiedCount !== 1) fail('Seats changed. Find another block.');
      const ticket = await createBooking(
        m.userId,
        { eventId: fresh.eventId, showId: show.id, seatIds, expectedTotal: amount },
        { session, id: fresh._id },
      );
      m.bookingId = ticket._id;
      m.seat = seats[index].label;
    }
    await fresh.save({ session });
  });
}

router.post('/:code/:action', limited, async (req, res) => {
  const { code, action } = req.params;
  const id = req.user.id,
    body = req.body || {};
  const room = await read(code);
  const me = memberOf(room, id),
    host = room.members[0] === me;
  if (!me && action !== 'join') fail('Join this room first.', 403);
  if (action === 'cancel' && room.stage === 'checkout') {
    await cancelGroup(room._id);
  } else {
    if (room.stage !== 'planning') fail('Voting has ended.');
    if (action === 'lock' || action === 'suggest') {
      if (!host) fail('Only the host can reserve seats.', 403);
      if (action === 'suggest') return res.json({ data: await recommend(room, await slots(room)) });
      await lock(room, body);
    } else {
      if (action === 'join') {
        if (!me && room.members.length >= 8) fail('The room is full.');
        if (!me) room.members.push(userInfo(req.user));
      } else if (action === 'vote') {
        if (!Number.isSafeInteger(body.budget) || body.budget < 1 || body.budget > 100000)
          fail('Enter a whole rupee budget from ₹1 to ₹100,000.', 400);
        if (!(await slots(room)).some((s) => s.id === body.showId)) fail('Choose an upcoming show.');
        me.vote = body.showId;
        me.budget = body.budget;
      } else if (action === 'leave' && !host) {
        room.members.splice(room.members.indexOf(me), 1);
      } else if (action === 'cancel' && host) {
        room.stage = 'cancelled';
      } else fail('Action unavailable.', 403);
      try {
        await room.save();
      } catch (err) {
        if (err.name === 'VersionError') fail('The room changed. Please try again.');
        throw err;
      }
    }
  }
  res.json({ data: await present(await read(code), id) });
});
export default router;
