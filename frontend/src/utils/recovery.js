import { seatBlocks, distinctPicks } from './seatFinder.js';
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
  for (const { row, block, total } of seatBlocks(rows, n, budget)) {
    const { seats } = row;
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
  return distinctPicks(candidates);
}
