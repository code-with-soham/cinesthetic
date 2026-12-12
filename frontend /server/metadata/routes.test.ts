import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { createApp } from '../app';

let server: http.Server;
let baseUrl: string;

before(async () => {
  const app = await createApp({
    enableFrontend: false,
    allowedOrigins: ['https://trusted.cinesthetic.app'],
  });
  server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

describe('Express API Security, Health & Metadata Contract Tests', () => {
  it('GET /api/health returns ok with security headers and hides x-powered-by', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    const body = (await res.json()) as any;
    assert.equal(body.status, 'ok');
    assert.equal(typeof body.tmdbConfigured, 'boolean');
    assert.ok(body.timestamp);
  });

  it('unknown /api/* route returns structured JSON 404 instead of HTML', async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(res.status, 404);
    assert.match(res.headers.get('content-type') || '', /application\/json/);
    const body = (await res.json()) as any;
    assert.equal(body.code, 'NOT_FOUND');
  });

  it('malformed JSON body returns clean 400 INVALID_JSON without leaking stack traces', async () => {
    const res = await fetch(`${baseUrl}/api/metadata/admin-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken":',
    });
    assert.equal(res.status, 400);
    const text = await res.text();
    assert.ok(!text.includes('SyntaxError:'));
    const body = JSON.parse(text);
    assert.equal(body.code, 'INVALID_JSON');
  });

  it('enforces allowlist CORS and blocks untrusted preflight origins', async () => {
    const allowed = await fetch(`${baseUrl}/api/health`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://trusted.cinesthetic.app' },
    });
    assert.equal(allowed.status, 204);
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://trusted.cinesthetic.app');

    const blocked = await fetch(`${baseUrl}/api/health`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://untrusted.example.org' },
    });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.headers.get('access-control-allow-origin'), null);
  });

  it('GET /api/metadata/status returns safe status info without secrets', async () => {
    const res = await fetch(`${baseUrl}/api/metadata/status`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as any;
    assert.equal(body.provider, 'tmdb');
    assert.ok(body.attributionText.includes('TMDB'));
    assert.equal(body.apiKey, undefined);
    assert.equal(body.accessToken, undefined);
  });

  it('rejects unauthenticated requests to admin-only metadata routes with 401', async () => {
    const searchRes = await fetch(`${baseUrl}/api/metadata/search?q=Dune`);
    assert.equal(searchRes.status, 401);

    const matchRes = await fetch(`${baseUrl}/api/metadata/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Dune' }),
    });
    assert.equal(matchRes.status, 401);

    const cacheRes = await fetch(`${baseUrl}/api/metadata/cache/clear`, {
      method: 'POST',
    });
    assert.equal(cacheRes.status, 401);
  });

  it('validates invalid path parameters on movie and person routes with 400', async () => {
    const badMovie = await fetch(`${baseUrl}/api/metadata/movie/not-an-id`);
    assert.equal(badMovie.status, 400);

    const badPerson = await fetch(`${baseUrl}/api/metadata/person/0`);
    assert.equal(badPerson.status, 400);
  });

  it('authenticates admin session, enforces ADMIN_PASSCODE override, validates search inputs, and revokes token on logout', async () => {
    // 1. Wrong credentials fail
    const badLogin = await fetch(`${baseUrl}/api/metadata/admin-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@cinestore.in', password: 'wrong-password' }),
    });
    assert.equal(badLogin.status, 401);

    // 2. When ADMIN_PASSCODE is set, demo password is rejected and ADMIN_PASSCODE is accepted
    const prevPasscode = process.env.ADMIN_PASSCODE;
    try {
      process.env.ADMIN_PASSCODE = 'super-secret-prod-pass';

      const demoRejected = await fetch(`${baseUrl}/api/metadata/admin-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@cinestore.in', password: 'admin123' }),
      });
      assert.equal(demoRejected.status, 401);

      const envAccepted = await fetch(`${baseUrl}/api/metadata/admin-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'ops@cinesthetic.app', password: 'super-secret-prod-pass' }),
      });
      assert.equal(envAccepted.status, 200);
      const { token } = (await envAccepted.json()) as { token: string };
      assert.ok(typeof token === 'string' && token.length >= 32);

      // 3. Authenticated invalid inputs return 400
      const badYear = await fetch(`${baseUrl}/api/metadata/search?q=Dune&year=1500`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(badYear.status, 400);

      const badLang = await fetch(`${baseUrl}/api/metadata/search?q=Dune&language=bad!`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(badLang.status, 400);

      // 4. Authenticated cache clear succeeds
      const clearRes = await fetch(`${baseUrl}/api/metadata/cache/clear`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(clearRes.status, 200);

      // 5. Logout revokes Bearer token immediately
      const logoutRes = await fetch(`${baseUrl}/api/metadata/admin-session/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(logoutRes.status, 200);

      const afterLogout = await fetch(`${baseUrl}/api/metadata/cache/clear`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(afterLogout.status, 401);
    } finally {
      if (prevPasscode === undefined) delete process.env.ADMIN_PASSCODE;
      else process.env.ADMIN_PASSCODE = prevPasscode;
    }
  });

  it('disables demo admin login in production when ADMIN_PASSCODE is unset', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevPasscode = process.env.ADMIN_PASSCODE;
    const prevAllow = process.env.ALLOW_DEMO_ADMIN;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.ADMIN_PASSCODE;
      delete process.env.ALLOW_DEMO_ADMIN;

      const res = await fetch(`${baseUrl}/api/metadata/admin-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@cinestore.in', password: 'admin123' }),
      });
      assert.equal(res.status, 401);
    } finally {
      if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNodeEnv;
      if (prevPasscode === undefined) delete process.env.ADMIN_PASSCODE;
      else process.env.ADMIN_PASSCODE = prevPasscode;
      if (prevAllow === undefined) delete process.env.ALLOW_DEMO_ADMIN;
      else process.env.ALLOW_DEMO_ADMIN = prevAllow;
    }
  });
});
