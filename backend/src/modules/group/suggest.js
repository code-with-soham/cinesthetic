import { getShowSeats } from '../inventory/inventory.service.js';

// Match the aisle shown by the seat map. Rank eligible runs by distance to centre.
export function bestBlock(records, size, base, budget) {
  const rows = new Map();
  for (const { seatId, status } of records) {
    if (!rows.has(seatId.rowLabel)) rows.set(seatId.rowLabel, []);
    rows.get(seatId.rowLabel).push({ seat: seatId, available: status === 'AVAILABLE' });
  }
  let best;
  const ordered = [...rows.keys()].sort((a, b) => a.length - b.length || a.localeCompare(b));
  ordered.forEach((label, y) => {
    const row = rows.get(label).sort((a, b) => a.seat.seatNumber - b.seat.seatNumber);
    const aisle = Math.floor(row.length / 2);
    for (let i = 0; i + size <= row.length; i++) {
      if (row.length >= 12 && i < aisle && i + size > aisle) continue;
      const block = row.slice(i, i + size);
      const first = block[0].seat;
      if (
        !block.every(
          ({ seat, available }, k) =>
            available && seat.seatType === first.seatType && seat.seatNumber === first.seatNumber + k,
        )
      )
        continue;
      const price = Math.round(base * 100);
      const amount = (450 + (first.seatType === 'PREMIUM' ? Math.round(price * 1.5) : price)) / 100;
      if (amount > budget) continue;
      const score =
        Math.abs(i + size / 2 - row.length / 2) / row.length +
        Math.abs(y + 0.5 - ordered.length * 0.58) / ordered.length;
      if (!best || score < best.score)
        best = {
          score,
          amount,
          tier: first.seatType,
          seats: block.map(({ seat }) => ({ id: String(seat._id), label: label + seat.seatNumber })),
        };
    }
  });
  return best;
}
export async function recommend(room, shows) {
  if (room.members.length < 2 || room.members.some((m) => !m.budget || !m.vote)) return null;
  const budget = Math.min(...room.members.map((m) => m.budget));
  // A tie goes to the earlier screening. Only consider shows the room voted for.
  for (const show of shows
    .filter((s) => s.votes && s.price + 4.5 <= budget)
    .sort((a, b) => b.votes - a.votes)) {
    const block = bestBlock(await getShowSeats(show.id), room.members.length, show.price, budget);
    if (block) return { ...block, show };
  }
  return null;
}
