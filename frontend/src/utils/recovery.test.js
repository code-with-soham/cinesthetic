import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seatAlternatives } from './recovery.js';
const row = (row, n, price = 150) => ({
  row,
  seats: Array.from({ length: n }, (_, i) => ({
    row,
    number: i + 1,
    price,
    tier: price === 150 ? 'Executive' : 'Premium',
    status: 'available',
  })),
});
test('recovery preserves group size and budget, prefers nearby seats and never crosses the aisle', () => {
  const a = row('A', 12, 225),
    b = row('B', 12),
    c = row('C', 12);
  b.seats[4].status = 'reserved';
  const suggestions = seatAlternatives([a, b, c], b.seats.slice(3, 6));
  assert.equal(suggestions.length, 3);
  for (const { block, total } of suggestions) {
    assert.equal(total, 450);
    assert.equal(block.length, 3);
    assert.ok(block.every((s) => s.status === 'available' && s.row !== 'A'));
    assert.ok(block[2].number <= 6 || block[0].number > 6);
  }
});
test('recovery excludes holes and partial matches', () => {
  const b = row('B', 4);
  const original = b.seats.slice(0, 3);
  b.seats.splice(1, 1);
  assert.deepEqual(seatAlternatives([b], original), []);
});
test('recovery ranks alternatives by proximity, accounting for double-letter rows', () => {
  const z = row('Z', 5);
  assert.equal(seatAlternatives([row('A', 5), row('AA', 5)], z.seats.slice(1, 4))[0].block[0].row, 'AA');
});
