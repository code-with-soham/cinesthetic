import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { apiRequest, getAuthToken, setAuthToken, SESSION_KEY } from '../services/apiClient.js';
import { authService } from '../services/authService.js';

const originalFetch = globalThis.fetch;
const user = { fullName: 'Session Test', role: 'user' };
const session = () => Response.json({ data: { user, token: 'new', browserSession: true } });
const storage = () => {
  const items = new Map();
  return {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: key => items.delete(key),
  };
};

beforeEach(() => {
  globalThis.window = Object.assign(new EventTarget(), {
    localStorage: storage(), sessionStorage: storage(),
  });
});
afterEach(() => {
  setAuthToken(null);
  delete globalThis.window;
  globalThis.fetch = originalFetch;
});

test('OTP verification persists only the login marker and logout removes it', async () => {
  globalThis.fetch = async (path, options) => {
    assert.equal(options.credentials, 'include');
    assert.equal(JSON.parse(options.body).browserSession, true);
    if (path === '/api/auth/verify-otp') return session();
    assert.equal(path, '/api/auth/logout');
    return Response.json({ success: true });
  };
  await authService.authenticate('verify-otp', { challengeId: 'example' });
  assert.equal(getAuthToken(), 'new');
  assert.ok(window.localStorage.getItem(SESSION_KEY));
  assert.equal(window.localStorage.getItem('cinesthetic_auth_token'), null);
  assert.equal(window.sessionStorage.getItem('cinesthetic_refresh'), null);
  await authService.logout();
  assert.equal(window.localStorage.getItem(SESSION_KEY), null);
  assert.equal(await authService.getCurrentUser(), null);
});

test('Google credentials use the persistent session route directly without an OTP request', async () => {
  const actions = [];
  globalThis.fetch = async (path, options) => {
    actions.push(path);
    assert.equal(options.credentials, 'include');
    assert.deepEqual(JSON.parse(options.body), { credential: 'google-test', browserSession: true });
    return session();
  };
  const result = await authService.authenticate('google', { credential: 'google-test' });
  assert.deepEqual(actions, ['/api/auth/google']);
  assert.deepEqual(result.user, user);
  assert.ok(window.localStorage.getItem(SESSION_KEY));
  assert.equal(getAuthToken(), 'new');
});

test('reopening after an outage retries the saved session without another OTP', async () => {
  window.localStorage.setItem(SESSION_KEY, 'existing');
  globalThis.fetch = async () => Response.json({}, { status: 503 });
  await assert.rejects(authService.getCurrentUser(), { status: 503 });
  assert.equal(window.localStorage.getItem(SESSION_KEY), 'existing');
  globalThis.fetch = async (path, options) => {
    assert.equal(path, '/api/auth/refresh');
    assert.equal(options.credentials, 'include');
    return session();
  };
  assert.deepEqual(await authService.getCurrentUser(), user);
  assert.equal(getAuthToken(), 'new');
});

test('an expired session ends without a refresh loop', async () => {
  window.localStorage.setItem(SESSION_KEY, 'expired');
  let attempts = 0;
  globalThis.fetch = async () => {
    attempts++;
    return Response.json({}, { status: 401 });
  };
  assert.equal(await authService.getCurrentUser(), null);
  assert.equal(await authService.getCurrentUser(), null);
  assert.equal(attempts, 1);
  assert.equal(window.localStorage.getItem(SESSION_KEY), null);
});

test('parallel protected requests share one rotation and retry with the renewed token', async () => {
  setAuthToken('old', null, true);
  let rotations = 0;
  globalThis.fetch = async (path, options) => {
    if (path === '/api/auth/refresh') {
      rotations++;
      return session();
    }
    if (options.headers.Authorization === 'Bearer old') return Response.json({}, { status: 401 });
    assert.equal(options.headers.Authorization, 'Bearer new');
    return Response.json({ success: true });
  };
  const results = await Promise.all([apiRequest('/api/auth/me'), apiRequest('/api/bookings/my')]);
  assert.ok(results.every(result => result.success));
  assert.equal(rotations, 1);
});

test('a stale request cannot replay under a switched account', async () => {
  setAuthToken('old', null, true);
  let requests = 0;
  globalThis.fetch = async () => {
    requests++;
    setAuthToken('other', null, true);
    return Response.json({}, { status: 401 });
  };
  await assert.rejects(apiRequest('/api/bookings', { method: 'POST' }), { status: 401 });
  assert.equal(requests, 1);
  assert.equal(getAuthToken(), 'other');
});
