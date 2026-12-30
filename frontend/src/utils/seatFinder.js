export const centreAisle = seats => seats.length >= 12 ? Math.floor(seats.length / 2) : -1;

export function* seatBlocks(rows, count, budget) {
  if (!Number.isInteger(count) || count < 1) return;
  for (const [index, row] of rows.entries()) {
    const { seats } = row;
    const aisle = centreAisle(seats);
    for (let i = 0; i + count <= seats.length; i++) {
      if (i < aisle && i + count > aisle) continue;
      const block = seats.slice(i, i + count);
      if (block.some((s, k) => s.status !== 'available' || s.number !== block[0].number + k)) continue;
      const total = block.reduce((sum, s) => sum + Math.round(s.price * 100), 0);
      if (!(total <= budget)) continue;
      yield {
        row, block, total,
        atAisle: i === aisle || i + count === aisle,
        offset: (2 * i + count - seats.length) / seats.length,
        depth: rows.length === 1 ? 0.5 : index / (rows.length - 1),
      };
    }
  }
}

export function distinctPicks(candidates) {
  const chosen = [];
  for (const c of candidates.sort((a, b) => a.score - b.score)) {
    if (!chosen.some(p => p.block.some(s => c.block.includes(s)))) chosen.push(c);
    if (chosen.length === 3) break;
  }
  return chosen;
}

export function findSeats(rows, count, mode, budget) {
  const candidates = [];
  for (const pick of seatBlocks(rows, count, budget)) {
    if (mode === 'Aisle' && !pick.atAisle) continue;
    const target = mode === 'Front' ? 0 : mode === 'Back' ? 1 : 0.6;
    const score = Math.abs(pick.depth - target) + Math.abs(pick.offset) * 0.65;
    candidates.push({ ...pick, score });
  }
  return distinctPicks(candidates);
}
