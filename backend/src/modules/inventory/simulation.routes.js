import { Router } from 'express';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { requireAdmin } from '../../middleware/auth.middleware.js';
import ShowInventory from './showInventory.model.js';
import { holdSeats } from './inventory.service.js';

// Separate collection, fresh ids and a TTL backstop for interrupted runs.
const schema = ShowInventory.schema.clone();
schema.index({ createdAt: 1 }, { expireAfterSeconds: 600 });
const Lab = mongoose.model('SimulationSeat', schema);
const router = Router();
const oid = () => new mongoose.Types.ObjectId();
let current;

async function run(job) {
  const show = oid();
  const ids = Array.from({ length: job.mode === 'single' ? 1 : job.mode === 'overlap' ? 3 : 4 }, oid);
  const requests = Array.from({ length: job.count }, (_, i) => {
    const start = job.mode === 'overlap' ? i : 2 * i;
    return { user: oid(), seats: job.mode === 'single' ? ids : ids.slice(start, start + 2) };
  });
  try {
    await Lab.insertMany(ids.map((seatId) => ({ showId: show, seatId })));
    const start = performance.now();
    await Promise.all(
      requests.map(async ({ user, seats }, i) => {
        try {
          await holdSeats(show, seats, user, Lab);
          job.results[i] = 'held';
        } catch (err) {
          job.results[i] = err.statusCode === 409 ? 'conflict' : 'error';
        }
      }),
    );
    job.ms = Math.round((performance.now() - start) * 100) / 100;
    const records = await Lab.find({ showId: show }).select('+heldByUserId').lean();
    job.owners = ids.map((id) => {
      const seat = records.find((s) => s.seatId.equals(id));
      if (seat?.status === 'AVAILABLE' && !seat.heldByUserId) return 0;
      if (seat?.status !== 'HELD') return -1;
      const owner = requests.findIndex((r) => r.user.equals(seat.heldByUserId));
      return owner < 0 ? -1 : owner + 1;
    });
    const wins = job.results.filter((r) => r === 'held').length;
    job.verified =
      !job.results.includes('error') &&
      wins === (job.mode === 'separate' ? 2 : 1) &&
      ids.every((id, i) => {
        const winning = requests.flatMap((r, j) =>
          job.results[j] === 'held' && r.seats.includes(id) ? [j + 1] : [],
        );
        return winning.length <= 1 && job.owners[i] === (winning[0] || 0);
      });
    job.state = 'complete';
  } catch {
    job.state = 'failed';
  } finally {
    await Lab.deleteMany({ showId: show }).catch(() => {});
  }
}
router.use(requireAdmin, (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.post(
  '/',
  rateLimit({
    windowMs: 60000,
    limit: 8,
    message: { message: 'Please wait a minute before another test.' },
  }),
  (req, res) => {
    const { mode, count, seat } = req.body || {};
    if (
      !['single', 'overlap', 'separate'].includes(mode) ||
      !Number.isInteger(count) ||
      count < 2 ||
      count > 100 ||
      (mode !== 'single' && count !== 2) ||
      typeof seat !== 'string' ||
      !/^[A-J][1-9]$/.test(seat)
    ) {
      return res.status(400).json({ message: 'Choose a valid scenario, seat and request count.' });
    }
    if (current?.state === 'running')
      return res.status(409).json({ message: 'Another simulation is running.' });
    current = {
      id: String(oid()),
      state: 'running',
      mode,
      count,
      seat,
      results: Array(count).fill('waiting'),
    };
    void run(current);
    res.status(202).json({ data: current });
  },
);
router.get('/:id', (req, res) => {
  if (current?.id !== req.params.id)
    return res.status(404).json({ message: 'Run unavailable. Start a new simulation.' });
  res.json({ data: current });
});
export default router;
