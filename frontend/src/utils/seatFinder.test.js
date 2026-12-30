import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSeats } from './seatFinder.js';

function row(row, n = 12, price = 150) {
  return { row, seats: Array.from({ length: n }, (_, i) => ({
    row, number: i + 1, price, status: 'available',
  })) };
}

test('preferences change the first result and alternatives are disjoint', () => {
  const rows = ['A', 'B', 'C', 'D'].map(r => row(r));
  for (const [mode, expected] of [['Balanced', 'C'], ['Front', 'A'], ['Back', 'D']]) {
    const picks = findSeats(rows, 2, mode, Infinity);
    assert.equal(picks[0].row.row, expected);
    assert.equal(new Set(picks.flatMap(p => p.block)).size, 6);
  }
});

test('aisle mode requires a real centre aisle and responds to reservations', () => {
  const rows = [row('A', 10), row('B')];
  rows[1].seats[5].status = 'reserved';
  const picks = findSeats(rows, 2, 'Aisle', 30000);
  assert.deepEqual(picks.map(p => p.block.map(s => s.number)), [[7, 8]]);
  rows[1].seats[6].status = 'reserved';
  assert.deepEqual(findSeats(rows, 2, 'Aisle', 30000), []);
});

test('budget is inclusive in paise and counts every seat', () => {
  const rows = [row('A', 3, 100.1)];
  assert.equal(findSeats(rows, 3, 'Balanced', 30030)[0].total, 30030);
  assert.deepEqual(findSeats(rows, 3, 'Balanced', 30029), []);
  assert.deepEqual(findSeats(rows, 0, 'Balanced', Infinity), []);
});
