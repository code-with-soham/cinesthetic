import { Room } from './room.js';
import { Booking } from '../booking/booking.model.js';
import { syncOrder } from '../payment/payment.service.js';
import { cancelGroup, retryRefunds } from './settlement.js';

// Recover even if every browser closed. A restarted service resumes from MongoDB.
export async function maintainGroups() {
  const expired = await Room.find({ stage: 'checkout', deadline: { $lte: new Date() } })
    .select('_id')
    .limit(25);
  for (const r of expired) await cancelGroup(r._id, true);
  await retryRefunds();
  const due = await Booking.find({ groupId: { $exists: true }, groupCheckAt: { $lte: new Date() } })
    .select('+groupCheckAt')
    .sort({ groupCheckAt: 1 })
    .limit(12);
  for (const b of due) {
    const age = Date.now() - b.holdUntil.getTime();
    const next = age < 0 ? 30000 : age < 600000 ? 120000 : 3600000;
    try {
      await syncOrder({ id: String(b.userId) }, String(b._id));
    } catch (error) {
      if (error.statusCode !== 409) console.warn('Group order awaiting reconciliation', String(b._id));
      await Booking.updateOne(
        { _id: b._id, groupCheckAt: b.groupCheckAt },
        age > 86400000
          ? { $unset: { groupCheckAt: 1 } }
          : { $set: { groupCheckAt: new Date(Date.now() + next) } },
      );
    }
  }
}

export function startGroupMaintenance() {
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      await maintainGroups();
    } catch (err) {
      console.error('Group maintenance failed', err.name);
    } finally {
      busy = false;
    }
  };
  void tick();
  setInterval(tick, 15000).unref();
}
