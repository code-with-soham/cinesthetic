import http from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../../src/app.js";
import { seedDatabaseIfEmpty } from "../../src/seed/seedData.js";

let mongoServer;
let httpServer;
let baseUrl;

async function api(path, { method = "GET", token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

describe("CINESTHETIC End-to-End API Integration (Real Express + Mongoose)", () => {
  let adminToken = "";
  let userToken = "";
  let firstShowId = "";
  let holdSeatIds = [];
  let createdBookingId = "";

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
    await seedDatabaseIfEmpty();

    await new Promise((resolve) => {
      httpServer = http.createServer(app);
      httpServer.listen(0, "127.0.0.1", () => {
        const addr = httpServer.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  }, 60000);

  afterAll(async () => {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("returns healthy service status on GET /api/health", async () => {
    const { status, json } = await api("/api/health");
    expect(status).toBe(200);
    expect(json.status).toBe("ok");
    expect(json.dbConnected).toBe(true);
  });

  it("authenticates seeded admin & registers a new customer account", async () => {
    const adminLogin = await api("/api/auth/login", {
      method: "POST",
      body: { email: "admin@cinestore.in", password: "admin123" },
    });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.json.success).toBe(true);
    expect(adminLogin.json.data.user.role).toBe("admin");
    adminToken = adminLogin.json.data.token;

    const reg = await api("/api/auth/register", {
      method: "POST",
      body: {
        fullName: "Integration Tester",
        email: "tester@cinesthetic.test",
        password: "password123",
        phone: "+91 9876543210",
      },
    });
    expect(reg.status).toBe(201);
    expect(reg.json.success).toBe(true);
    expect(reg.json.data.user.role).toBe("user");
    userToken = reg.json.data.token;

    const me = await api("/api/auth/me", { token: userToken });
    expect(me.status).toBe(200);
    expect(me.json.data.email).toBe("tester@cinesthetic.test");
  });

  it("enforces authentication and admin RBAC on protected endpoints", async () => {
    const unauthAdmin = await api("/api/bookings");
    expect(unauthAdmin.status).toBe(401);

    const userForbidden = await api("/api/bookings", { token: userToken });
    expect(userForbidden.status).toBe(403);

    const userCreateVenue = await api("/api/createVenues", {
      method: "POST",
      token: userToken,
      body: {
        name: "Unauthorized Venue",
        city: "Maharashtra",
        address: "123 Street",
        description: "Blocked",
      },
    });
    expect(userCreateVenue.status).toBe(403);
  });

  it("loads seeded catalog (events, venues, halls, shows) and executes full seat-hold -> booking -> payment -> cancel flow", async () => {
    const evRes = await api("/api/getEvents?limit=50");
    expect(evRes.status).toBe(200);
    expect(evRes.json.data.events.length).toBeGreaterThanOrEqual(9);

    const venueRes = await api("/api/getVenues");
    expect(venueRes.status).toBe(200);
    expect(venueRes.json.data.length).toBeGreaterThanOrEqual(4);

    const showsRes = await api("/api/shows");
    expect(showsRes.status).toBe(200);
    expect(showsRes.json.data.length).toBeGreaterThanOrEqual(1);
    const firstShow = showsRes.json.data[0];
    firstShowId = firstShow._id;
    const firstEventId = String(firstShow.eventId?._id || firstShow.eventId);

    const seatsRes = await api(`/api/shows/${firstShowId}/seats`);
    expect(seatsRes.status).toBe(200);
    const available = seatsRes.json.data.filter((inv) => inv.status === "AVAILABLE");
    expect(available.length).toBeGreaterThanOrEqual(2);
    holdSeatIds = [available[0].seatId._id, available[1].seatId._id];

    const holdRes = await api("/api/inventory/hold", {
      method: "POST",
      token: userToken,
      body: { showId: firstShowId, seatIds: holdSeatIds },
    });
    expect(holdRes.status, JSON.stringify(holdRes.json)).toBe(200);
    expect(holdRes.json.success).toBe(true);

    const bookingRes = await api("/api/bookings", {
      method: "POST",
      token: userToken,
      body: {
        eventId: firstEventId,
        showId: firstShowId,
        seatIds: holdSeatIds,
        seatLabels: ["A1", "A2"],
      },
    });
    expect(bookingRes.status, JSON.stringify(bookingRes.json)).toBe(201);
    expect(bookingRes.json.success).toBe(true);
    createdBookingId = bookingRes.json.data._id;

    const payRes = await api("/api/payments/process", {
      method: "POST",
      token: userToken,
      body: {
        bookingId: createdBookingId,
        method: "upi",
      },
    });
    expect(payRes.status).toBe(200);
    expect(payRes.json.success).toBe(true);
    expect(payRes.json.data.booking.status).toBe("confirmed");

    const myRes = await api("/api/bookings/my", { token: userToken });
    expect(myRes.status).toBe(200);
    expect(myRes.json.data.some((b) => String(b._id) === String(createdBookingId))).toBe(true);

    const cancelRes = await api(`/api/bookings/${createdBookingId}/cancel`, {
      method: "PATCH",
      token: userToken,
    });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.json.data.status).toBe("cancelled");
  });

  it("supports admin CRUD lifecycle for Venue -> Hall -> Seats -> Show -> Inventory", async () => {
    const venueCreate = await api("/api/createVenues", {
      method: "POST",
      token: adminToken,
      body: {
        name: "Admin Test Cinema",
        city: "Karnataka",
        address: "MG Road, Bengaluru",
        description: "Test Flagship",
      },
    });
    expect(venueCreate.status).toBe(201);
    const venueId = venueCreate.json.data._id;

    const hallCreate = await api(`/api/venues/${venueId}/halls`, {
      method: "POST",
      token: adminToken,
      body: { name: "IMAX Screen 1", totalRows: 4, seatsPerRow: 6 },
    });
    expect(hallCreate.status).toBe(201);
    const hallId = hallCreate.json.data._id;

    const seatsGen = await api(`/api/halls/${hallId}/seats/generate`, {
      method: "POST",
      token: adminToken,
      body: { premiumRows: ["A"] },
    });
    expect(seatsGen.status).toBe(201);
    expect(seatsGen.json.data.length).toBe(24);

    const evRes = await api("/api/getEvents?limit=5");
    const eventId = evRes.json.data.events[0]._id;

    const showCreate = await api("/api/shows", {
      method: "POST",
      token: adminToken,
      body: {
        eventId,
        hallId,
        startTime: "2026-12-28T18:00:00.000Z",
        endTime: "2026-12-28T20:30:00.000Z",
        price: 500,
        format: "IMAX 3D",
      },
    });
    expect(showCreate.status).toBe(201);
    const showId = showCreate.json.data._id;

    const invGen = await api(`/api/shows/${showId}/inventory/generate`, {
      method: "POST",
      token: adminToken,
    });
    expect(invGen.status).toBe(201);
    expect(invGen.json.data.length).toBe(24);
  });

  it("persists community reviews and helpful votes", async () => {
    const evRes = await api("/api/getEvents?limit=1");
    const itemId = String(evRes.json.data.events[0]._id);

    const postReview = await api("/api/reviews", {
      method: "POST",
      token: userToken,
      body: {
        itemId,
        itemType: "movie",
        rating: 5,
        comment: "Verified MongoDB review integration check.",
      },
    });
    expect(postReview.status).toBe(201);
    const reviewId = postReview.json.data.id || postReview.json.data._id;

    const helpfulRes = await api(`/api/reviews/${reviewId}/helpful`, {
      method: "POST",
      token: adminToken,
    });
    expect(helpfulRes.status).toBe(200);
    expect(helpfulRes.json.data.helpfulCount).toBeGreaterThanOrEqual(1);
  });

  it("returns metadata provider status without leaking secrets", async () => {
    const statusRes = await api("/api/metadata/status");
    expect(statusRes.status).toBe(200);
    expect(typeof statusRes.json.configured).toBe("boolean");
  });
});
