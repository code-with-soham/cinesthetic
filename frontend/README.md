# CINESTHETIC — Cinema & Live Event Platform

CINESTHETIC is a responsive movie discovery, live event ticketing, and cinema operations platform built with **React 19**, **JavaScript (JSX)**, **Vite**, **CSS**, and an **Express** backend server.

## Features

- **Editorial Cinema & Event Catalogue**: Hero showcase, category tabs, on-demand filters (language, genre, format), quick search (`⌘K` / `Ctrl+K`), and Indian state location selector.
- **Rich Movie & Person Discovery**: 12-section movie detail views with posters, backdrops, cast & crew credits, clickable actor/director biography & filmography profiles, media galleries, official trailers, and related films.
- **Separated Rating System**: Distinct presentation for IMDb ratings (reference), TMDB ratings (when synced), and CINESTHETIC verified audience reviews with star breakdowns and helpful votes.
- **Interactive Booking Flow**: Date & showtime selection, responsive auditorium seat map (fit-to-screen + 100% zoom on mobile), gourmet food add-ons, promo codes (`CINE2026`, `VIP50`), checkout, and downloadable digital QR boarding pass.
- **Official TMDB Metadata Integration**: Server-side Express proxy (`/api/metadata/*`) with short-lived bounded LRU caching, multi-signal movie matching, rate limiting, and Admin TMDB Studio for syncing, searching, importing, and auditing movie metadata.
- **Admin Operations Studio**: Role-gated studio for venues, auditorium halls, interactive seat matrices, movies/events, scheduled shows, bookings, and TMDB metadata synchronization.

---

## Development

Follow the [root setup guide](../README.md) to start both services and configure Razorpay test mode. Run `npm run dev` here only when the Express API is already running. Vite uses the `/api` proxy by default. For separate deployments set `VITE_API_BASE_URL` to the API origin before building.

`npm test` runs the utility tests. `npm run build` produces the static bundle in `dist`.
