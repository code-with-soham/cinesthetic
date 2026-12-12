# CINESTHETIC — Cinema & Live Event Platform

CINESTHETIC is a responsive movie discovery, live event ticketing, and cinema operations platform built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, and an **Express** backend server.

## Features

- **Editorial Cinema & Event Catalogue**: Hero showcase, category tabs, on-demand filters (language, genre, format), quick search (`⌘K` / `Ctrl+K`), and Indian state location selector.
- **Rich Movie & Person Discovery**: 12-section movie detail views with posters, backdrops, cast & crew credits, clickable actor/director biography & filmography profiles, media galleries, official trailers, and related films.
- **Separated Rating System**: Distinct presentation for IMDb ratings (reference), TMDB ratings (when synced), and CINESTHETIC verified audience reviews with star breakdowns and helpful votes.
- **Interactive Booking Flow**: Date & showtime selection, responsive auditorium seat map (fit-to-screen + 100% zoom on mobile), gourmet food add-ons, promo codes (`CINE2026`, `VIP50`), checkout, and downloadable digital QR boarding pass.
- **Official TMDB Metadata Integration**: Server-side Express proxy (`/api/metadata/*`) with short-lived bounded LRU caching, multi-signal movie matching, rate limiting, and Admin TMDB Studio for syncing, searching, importing, and auditing movie metadata.
- **Admin Operations Studio**: Role-gated studio for venues, auditorium halls, interactive seat matrices, movies/events, scheduled shows, bookings, and TMDB metadata synchronization.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion, Lucide Icons
- **Backend**: Node.js, Express 4 (`server.ts` + `server/app.ts`)
- **Build & Tooling**: Vite 6, esbuild, tsx, Node built-in test runner (`node:test`)

---

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Fill in server-only secrets in `.env` (never commit `.env` to Git):
   - `TMDB_ACCESS_TOKEN` or `TMDB_API_KEY` — Official TMDB v3/v4 credentials for live movie metadata synchronization.
   - `ADMIN_PASSCODE` — Recommended strong passcode for `/api/metadata/admin-session` (automatically disables preview demo admin credentials when set).

3. **Start the development server** (runs Express + Vite middleware on port `3000`):
   ```bash
   npm run dev
   ```

---

## Build, Test & Typecheck Commands

```bash
# TypeScript static type check
npm run lint

# Run all automated unit and API integration tests
npm test

# Production build (client bundle in dist/ + server bundle in dist/server.cjs)
npm run build

# Start production server (serves dist/ static assets + /api/*)
NODE_ENV=production npm start
```

---

## Environment Variables Reference

| Variable | Required | Scope | Description |
|---|---|---|---|
| `PORT` | No (default `3000`) | Server | HTTP port Express binds on (`0.0.0.0`). |
| `NODE_ENV` | Yes (`production` in prod) | Server | Enables static asset serving, HSTS header, and disables demo admin fallback. |
| `APP_URL` | Recommended | Server | Public deployment URL (automatically trusted for same-origin CORS). |
| `ALLOWED_ORIGINS` | Optional | Server | Comma-separated allowlist of extra origins permitted to call `/api/*`. |
| `TMDB_ACCESS_TOKEN` | For live TMDB sync | Server only | TMDB API Read Access Token (Bearer auth). Never expose with `VITE_`. |
| `TMDB_API_KEY` | Alternative to token | Server only | TMDB API v3 key. Never expose with `VITE_`. |
| `ADMIN_PASSCODE` | Required in prod | Server only | Server-verified passcode for admin metadata API sessions. |

---

## Important Production Readiness Notes (Before Commercial Launch)

Before deploying CINESTHETIC for real commercial ticketing traffic, complete these architectural upgrades:

1. **Replace Browser `localStorage` with a Persistent Server Database**:
   - Currently, user accounts, venues, halls, seats, bookings, favorites, reviews, and catalog edits persist locally in the browser (`src/data/schemaStore.ts` and `src/context/BookingContext.tsx`).
   - Migrate collections to PostgreSQL, MongoDB, or Cloud Firestore behind authenticated REST APIs with transactional seat locking.
2. **Production User Authentication & Password Hashing**:
   - Replace client-side demo authentication (`schemaStore.ts`) with server-side authentication (Firebase Auth, Auth0, or server-hashed `argon2`/`scrypt` passwords with `HttpOnly; Secure` session cookies or JWTs).
3. **Real Payment Gateway Integration**:
   - Replace the simulated checkout timer in `src/components/BookingFlow/StepCheckout.tsx` with a real PCI-compliant gateway (Razorpay / Stripe) using server-side order creation and signed webhook verification.
4. **TMDB Commercial Licensing & Attribution**:
   - Commercial use of the TMDB API requires an active commercial license with TMDB. Preserve the attribution notice (`This product uses the TMDB API but is not endorsed or certified by TMDB.`).
5. **Dependency Maintenance**:
   - Run `npm audit` / `bun audit` in CI and upgrade Express / Vite transitive packages on your deployment target.

---

## Attribution

This product uses the TMDB API but is not endorsed or certified by TMDB.
