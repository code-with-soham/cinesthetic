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

## Run the app locally

Use Node.js 22.20 or later and npm. From the repository root, install dependencies on a fresh checkout, then start both services.

```powershell
npm run setup
npm run dev
```

Open [CINESTHETIC](http://127.0.0.1:5173) and check [API health](http://127.0.0.1:5173/api/health). Vite proxies requests to Express on port 5000. The first setup may download a MongoDB binary. Stop the app with Ctrl+C in the terminal that started it.

The local launcher uses a single-node MongoDB replica set on port 27173 with data in the ignored `backend/.local-db` folder. It uses an in-process cache and ignores configured MongoDB and Redis URLs. The local database `cinestore_india` contains an [Indian catalogue](CATALOGUE.md) when first initialized. The old local `cinesthetic` database is retained separately. To inspect it, set `LOCAL_DB_NAME=cinesthetic` before starting the development launcher. The catalogue is a dated snapshot. No external booking inventory is imported.

**Local admin** uses `admin@cinestore.in` and `admin123` on a new local database without a custom administrator. Change this password before sharing access. Never use these development credentials in production. Customers use **Sign Up** with their own email or Google. Email and password sign-ins require an emailed code. Google sign-in verifies the Google ID token directly. Follow the [email, Google and Razorpay setup guide](SETUP.md) before testing customer sign-in or payments.

## Publish and book a show

1. Sign in using the Admin tab. In **Venues & Halls**, create a venue and add a hall. The hall form generates numbered seats. The first two rows are premium.
2. Choose an existing catalogue entry or publish a title in **Events & Movies**. In **Shows**, select the title and hall, set a future start time, format and price, then schedule it. Start times use the administrator's browser time zone. The customer schedule displays Indian time.
3. Sign in as a customer, search for the title, and select a date, venue and seats. Continue to checkout to hold the seats for five minutes. Going back releases them. Premium seats cost 1.5 times the base price.
4. Optionally apply a code such as `CINE2026`. Follow the Razorpay setup below before paying. A confirmed booking has a downloadable test pass with a QR code. **My Tickets** offers payment status checks for pending orders and cancellation for active bookings.
5. In **Bookings**, an admin can inspect payment and refund status and cancel bookings. Resolve active bookings and holds before cancelling a show. The **Users** section is read-only.

## Razorpay test checkout

Use a Razorpay Test Mode account and [Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/). Enable automatic capture. Add the following variables in `backend/.env`. The development launcher reloads these keys on save. Other launch modes require a restart.

```dotenv
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

The first two values are required. The key ID must start with `rzp_test_`. Keep all secrets on the server. Never commit the file or place secrets in frontend environment variables. Missing credentials block payment. This project only accepts test payments.

For automatic recovery after a missed browser callback, configure an HTTPS webhook at `/api/payments/webhook` for `payment.captured`, `refund.processed` and `refund.failed`. Set the webhook secret to the same distinct value on the server and in the Razorpay dashboard. A local-only server cannot receive remote webhooks. A pending order can also be checked manually under **My Tickets**.

The API calculates prices, creates an INR order, verifies the checkout signature and fetches payment details from Razorpay before confirmation. A late capture after seat expiry triggers a refund request. Pending refunds need a webhook or dashboard follow-up.

## Use a configured database

`npm start` runs both services using the backend environment, including `MONGO_URI`. Use an initialized MongoDB replica set or Atlas with a database name. Set a private `JWT_SECRET`, and optionally `REDIS_URL` and TMDB credentials. Set `AUTO_SEED=false` for existing data. To provision an administrator in a new database, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` together. Remove them after the first successful startup. Existing customer accounts are never automatically promoted.

The merged authentication API accepts existing bcrypt and scrypt password hashes. Existing sessions may require signing in again. Old database records are not renamed. An older MongoDB text index using the default `language` override can reject multilingual titles. Review existing indexes before using a legacy database. The new event text index uses `searchLanguage`.

## Verification

```powershell
npm test
npm run build
```

The backend integration suite uses isolated MongoDB instances and simulated gateway replies. It tests role restrictions, seat contention, duplicate payment verification, mismatched amounts, invalid signatures, late captures and cancellations. The frontend build is written to `frontend/dist`.

## Docker development stack

Use a root `.env` for Compose variables, including the Razorpay test credentials, mail settings and Google client ID. Run `docker compose up --build`. The frontend container serves the Vite build through nginx and proxies `/api` to Express. MongoDB and Redis use named volumes. The Compose stack and local launcher use the same web ports by default, so run one at a time.
