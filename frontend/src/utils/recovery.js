const rowNumber = (label) => [...label].reduce((sum, ch) => sum * 26 + ch.charCodeAt(0) - 64, 0);
const cost = (seats) => seats.reduce((sum, s) => sum + Math.round(s.price * 100), 0);

export function seatAlternatives(rows, original) {
  if (!original.length) return [];
  const n = original.length;
  const average = (f) => original.reduce((sum, s) => sum + f(s), 0) / n;
  const y = average((s) => rowNumber(s.row)),
    x = average((s) => s.number);
  const budget = cost(original);
  const candidates = [];
  for (const row of rows) {
    const seats = row.seats;
    const aisle = Math.floor(seats.length / 2);
    for (let i = 0; i + n <= seats.length; i++) {
      if (seats.length >= 12 && i < aisle && i + n > aisle) continue;
      const block = seats.slice(i, i + n);
      if (block.some((s, k) => s.status !== 'available' || s.number !== block[0].number + k)) continue;
      const total = cost(block);
      if (total > budget) continue;
      const centre = block[0].number + (n - 1) / 2;
      const dy = Math.abs(rowNumber(row.row) - y);
      const sameTier = original.every((s) => s.tier === block[0].tier);
      const score =
        dy * 3 +
        Math.abs(centre - x) +
        Math.abs(centre - (seats.length + 1) / 2) * 0.2 +
        (sameTier ? 0 : 5);
      candidates.push({
        block,
        total: total / 100,
        score,
        reason: dy === 0 ? 'Same row' : sameTier ? 'Same tier' : 'Lower price',
      });
    }
  }
  // Remove near-duplicates so that each choice offers a genuinely different block.
  const chosen = [];
  for (const c of candidates.sort((a, b) => a.score - b.score)) {
    if (!chosen.some((p) => p.block.some((s) => c.block.includes(s)))) chosen.push(c);
    if (chosen.length === 3) break;
  }
  return chosen;
}
