# Development Guide

## Merged API

See the [setup and checkout guide](../README.md). Express routes live under `backend/src`. The React service clients live under `frontend/src/services`. Paths below are relative to `/api`.

| Area | Requests |
| --- | --- |
| Accounts | POST /auth/register, /auth/login, /auth/refresh, /auth/logout, /auth/password/change. GET /auth/me. GET or PUT /auth/profile |
| Admin | GET /auth/users. PATCH /auth/users/:id/role. GET /bookings and /payments |
| Catalogue | GET /getEvents, /getVenues, /halls, /shows. Admin POST /createEvents, /createVenues, /venues/:venueId/halls, /shows |
| Inventory | Admin POST /halls/:hallId/seats/generate and /shows/:showId/inventory/generate. GET /shows/:showId/seats |
| Reservations | Authenticated POST /inventory/hold, /inventory/release and /bookings. GET /bookings/my. PATCH /bookings/:id/cancel |
| Payments | POST /payments/order, /payments/process and /payments/sync. GET /payments/my. Signed POST /payments/webhook |

Public reads support browsing before sign-in. The frontend polls seat availability every eight seconds. Hold and release operations use the authenticated user and a MongoDB transaction. Booking binds held seat IDs to the booking ID. Confirmation writes the payment, seat states, event count and booking status in one transaction. External payment and refund requests stay outside retriable MongoDB transactions.

## Git Workflow

Feature and chore branches should be created from `develop`.

```text
feature/chore branch
        ↓
       PR
        ↓
     develop
        ↓
       PR
        ↓
      main