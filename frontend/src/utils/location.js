import { CITIES, DEFAULT_STATE } from '../data/mockData.js';

const key = 'cinesthetic.selectedState';

export function readState() {
  try {
    const saved = localStorage.getItem(key);
    return CITIES.some(c => c.name === saved) ? saved : DEFAULT_STATE;
  } catch {
    return DEFAULT_STATE;
  }
}

export function rememberState(state) {
  try { localStorage.setItem(key, state); } catch { /* Storage may be blocked. */ }
}

// Ray casting in GeoJSON longitude/latitude order, excluding interior rings.
function inside(ring, x, y) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

export function lookupState(boundaries, { longitude, latitude }) {
  return CITIES.find(({ code }) => boundaries[code]?.some(([outer, ...holes]) =>
    inside(outer, longitude, latitude) && !holes.some(hole => inside(hole, longitude, latitude))
  ))?.name;
}

export async function detectState(geo = globalThis.navigator?.geolocation) {
  if (!geo) throw new Error('Location is unavailable. Choose your state below.');
  const coords = await new Promise((resolve, reject) => {
    geo.getCurrentPosition(pos => resolve(pos.coords), err => {
      const reason = err.code === 1 ? 'Location permission was denied.'
        : err.code === 3 ? 'Location lookup timed out.' : 'Location is unavailable.';
      reject(new Error(reason + ' Try again or select your state below.'));
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 });
  });
  const { default: boundaries } = await import('../data/stateBoundaries.json').catch(() => {
    throw new Error('Could not load state boundaries. Retry or select your state below.');
  });
  const state = lookupState(boundaries, coords);
  if (!state) throw new Error('Could not match this location to an Indian state. Select one below.');
  return state;
}
