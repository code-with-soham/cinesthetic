import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CITIES, DEFAULT_STATE } from '../data/mockData.js';
import { lookupState, detectState, readState, rememberState } from './location.js';

const map = JSON.parse(readFileSync(new URL('../data/stateBoundaries.json', import.meta.url)));

test('every Indian state and union territory can be selected', () => {
  assert.equal(CITIES.length, 36);
  assert.deepEqual(CITIES.map(c => c.code).sort(), Object.keys(map).sort());
});

test('matches positions locally across India and rejects foreign locations', () => {
  for (const [latitude, longitude, expected] of [
    [22.5726, 88.3639, 'West Bengal'], [26.7271, 88.3953, 'West Bengal'],
    [19.076, 72.8777, 'Maharashtra'], [28.6139, 77.209, 'Delhi NCR'],
    [12.9716, 77.5946, 'Karnataka'], [17.385, 78.4867, 'Telangana'],
    [30.7333, 76.7794, 'Chandigarh'], [11.6234, 92.7265, 'Andaman and Nicobar Islands'],
    [23.8103, 90.4125, undefined], [0, 0, undefined],
  ]) assert.equal(lookupState(map, { latitude, longitude }), expected);
});

test('West Bengal default and manual preferences survive a failed lookup', async () => {
  const memory = new Map();
  globalThis.localStorage = { getItem: k => memory.get(k), setItem: (k, v) => memory.set(k, v) };
  try {
    assert.equal(DEFAULT_STATE, 'West Bengal');
    assert.equal(readState(), 'West Bengal');
    rememberState('Kerala');
    await assert.rejects(detectState(null), /unavailable/);
    for (const [code, message] of [[1, /denied/], [2, /unavailable/], [3, /timed out/]]) {
      await assert.rejects(detectState({ getCurrentPosition: (_, fail) => fail({ code }) }), message);
    }
    assert.equal(readState(), 'Kerala');
    rememberState('Invalid');
    assert.equal(readState(), DEFAULT_STATE);
  } finally { delete globalThis.localStorage; }
});
