# CINESTHETIC — Cinema & Live Event Booking Platform

Integrated full-stack platform pairing the **CINESTHETIC** React (JavaScript ES6+ JSX + Pure CSS3) web frontend with the **Node.js + Express 5 + MongoDB (Mongoose) + Redis** ticket booking backend.

---

## Architecture Overview

```text
CINESTHETIC/
├── frontend/                  # React 19 + JavaScript (JSX) + Pure CSS3 + Vite
│   ├── public/
│   ├── src/
│   │   ├── components/        # Modular JSX UI components (Catalog, Detail, Rating, BookingFlow, Admin)
│   │   ├── context/           # ThemeContext, AuthContext, BookingContext (API-backed state)
│   │   ├── data/              # Static UI reference constants (Indian states, snack add-ons)
│   │   ├── services/          # Centralized REST API layer (apiClient, auth, catalog, booking, admin, metadata)
│   │   ├── styles/            # Pure CSS3 design system (tokens, base, layout, catalog, details, booking, modals-admin)
│   │   ├── utils/             # Metadata, rating, and responsive utilities + Node test suite
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── .env.example
│
├── backend/                   # Express 5 + Mongoose 9 + Redis + JWT RBAC API server
│   ├── src/
│   │   ├── config/            # Environment loader, MongoDB connection, Redis (with dev in-memory fallback)
│   │   ├── middleware/        # JWT authentication, optional auth, and requireAdmin RBAC
│   │   ├── modules/           # auth, booking, event (events/venues/shows), hall, inventory, payment, review, metadata
│   │   ├── routes/            # Backward-compatible Express routers mounted at /api
│   │   ├── seed/              # Idempotent seedDatabaseIfEmpty()
│   │   ├── app.js             # Express app with CORS, security headers, health & error handlers
│   │   └── server.js          # Server bootstrap
│   ├── test/                  # Vitest unit + end-to-end Mongoose API integration suites
│   ├── package.json
│   └── .env.example
│
├── docs/                      # Architecture and concurrency design docs
├── docker-compose.yml         # MongoDB replica set, Redis, backend, and frontend containers
├── .env.example
└── README.md
```

---

## Prerequisites

- **Node.js**: v20+ (tested on Node v24.x)
- **MongoDB**: Local MongoDB (`mongod --replSet rs0`), MongoDB Atlas, or Docker Compose
- **Redis**: Optional for production caching (`REDIS_URL`). Automatically falls back to an in-memory cache in local development if omitted.

---

## Environment Configuration

1. Copy environment templates (never commit `.env` files to Git):
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
2. Set strong `JWT_SECRET` and your `MONGO_URI` in `backend/.env`. Add `TMDB_ACCESS_TOKEN` or `TMDB_API_KEY` if you want live TMDB metadata enrichment.
3. In `frontend/.env`, leave `VITE_API_BASE_URL` unset (or set to `""`) in Vite dev to use the built-in `/api` proxy, or point to your deployed backend URL (e.g. `https://api.example.com`).

---

## Local Development Commands

### 1. Backend API Server (`http://localhost:5000`)

```bash
cd backend
npm install
npm run dev
```

*(For quick local evaluation without a local MongoDB daemon installed, set `USE_IN_MEMORY_DB=true AUTO_SEED=true` when starting.)*

### 2. Frontend Web Application (`http://localhost:5173`)

```bash
cd frontend
npm install
npm run dev
```

Vite automatically proxies `/api/*` requests to `http://localhost:5000`.

### Demo Seed Credentials (when `AUTO_SEED=true` on empty DB)
- **User**: `koushik.hashcode@gmail.com` / `user123`
- **Admin**: `admin@cinestore.in` / `admin123`

---

## Testing & Verification

```bash
# Backend unit & MongoDB integration tests (Vitest)
cd backend && npm test

# Frontend JS utility tests (Node built-in test runner)
cd frontend && npm test
```

---

## Production Build & Deployment

### Frontend Static Production Bundle
```bash
cd frontend
npm ci
VITE_API_BASE_URL=https://api.your-domain.com npm run build
```
Serve `frontend/dist/` via Nginx, Caddy, Vercel, or Cloudflare Pages.

### Backend Production Server
```bash
cd backend
npm ci --omit=dev
NODE_ENV=production PORT=5000 MONGO_URI="..." REDIS_URL="..." JWT_SECRET="..." npm start
```

### Docker Compose
```bash
docker compose up --build -d
```
