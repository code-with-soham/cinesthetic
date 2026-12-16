import { createHmac } from "node:crypto";
import { vi } from "vitest";
import http from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import app from "../../src/app.js";
import { seedDatabaseIfEmpty } from "../../src/seed/seedData.js";

import nodemailer from "nodemailer";
import { OAuth2Client } from "google-auth-library";
import { User } from "../../src/modules/auth/user.model.js";

let lastCode;
const verify = (response, code = lastCode) => api("/api/auth/verify-otp", {
  method: "POST", body: { challengeId: response.json.data.challengeId, code },
});
let mongoServer;
let httpServer;
let baseUrl;

async function api(path, { method = "GET", token, body, cookie } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json, cookie: res.headers.get("set-cookie"), cache: res.headers.get("cache-control") };
}

describe("CINESTHETIC End-to-End API Integration (Real Express + Mongoose)", () => {
  let adminToken = "";
  let userToken = "";
  let firstShowId = "";
  let holdSeatIds = [];
  let createdBookingId = "";
  let gatewayOverride = {};

  beforeAll(async () => {

    for (const key of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "GOOGLE_CLIENT_ID"]) vi.stubEnv(key, "test");
    for (const key of ["ADMIN_EMAIL", "RESEND_API_KEY", "BREVO_API_KEY", "OTP_FROM"]) vi.stubEnv(key, "");
    vi.spyOn(nodemailer, "createTransport").mockReturnValue({
      sendMail: async message => { lastCode = message.text.match(/\d{6}/)[0]; },
    });
    vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "webhook-test");
    vi.stubEnv("RAZORPAY_KEY_ID", "rzp_test_integration");
    vi.stubEnv("RAZORPAY_KEY_SECRET", "integration-only");
    const localFetch = globalThis.fetch;
    const orders = new Map();
    vi.stubGlobal("fetch", async (url, options) => {
      if (url.startsWith("http://127.0.0.1:")) return localFetch(url, options);
      if (!url.startsWith("https://api.razorpay.com/v1/")) throw new Error("Unexpected remote request");
      if (url.endsWith("/orders")) {
        const order = { ...JSON.parse(options.body), id: "order_" + orders.size };
        orders.set(order.id, order);
        return Response.json(order);
      }
      if (url.endsWith("/refund")) {
        return Response.json({ id: "rfnd_1", payment_id: url.split("/").at(-2), status: "processed" });
      }
      const id = url.split("/").at(-1);
      const order_id = id.replace("pay_", "order_");
      return Response.json({ id, order_id, amount: orders.get(order_id)?.amount, status: "captured",
        captured: true, currency: "INR", method: "upi", ...gatewayOverride });
    });
    mongoServer = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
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
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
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
    expect(json.razorpayTestConfigured).toBe(true);
    expect(JSON.stringify(json)).not.toContain("rzp_test_");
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
    expect(reg.status).toBe(202);
    expect(reg.json.data.token).toBeUndefined();
    expect(await User.exists({ email: reg.json.data.email })).toBeNull();
    expect((await verify(reg, lastCode === "123456" ? "333333" : "123456")).status).toBe(400);
    const verified = await verify(reg);
    expect((await verify(reg)).status).toBe(400);
    expect(reg.json.success).toBe(true);
    expect(verified.json.data.user.role).toBe("user");
    userToken = verified.json.data.token;

    const me = await api("/api/auth/me", { token: userToken });
    expect(me.status).toBe(200);
    expect(me.json.data.email).toBe("tester@cinesthetic.test");
  });

  it("requires a fresh code on login, throttles requests and fails closed without mail", async () => {
    const signIn = () => api("/api/auth/login", { method: "POST", body: { email: "tester@cinesthetic.test", password: "password123" } });
    vi.stubEnv("SMTP_PASS", "");
    expect((await signIn()).status).toBe(503);
    vi.stubEnv("SMTP_PASS", "test");
    const challenge = await signIn();
    expect(challenge.status).toBe(202);
    expect(challenge.json.data.token).toBeUndefined();
    expect((await signIn()).status).toBe(429);
    await mongoose.connection.collection("emailchallenges").updateMany({}, { $set: { expiresAt: new Date(0) } });
    expect((await verify(challenge)).status).toBe(400);
  });

  it("limits guesses, renews a code and consumes it exactly once on concurrent submissions", async () => {
    const register = email => api("/api/auth/register", { method: "POST", body: {
      email, fullName: "Email Test", password: "testing123",
    } });
    const locked = await register("locked@example.org");
    const wrong = lastCode === "000000" ? "999999" : "000000";
    for (let i = 0; i < 5; i++) expect((await verify(locked, wrong)).status).toBe(400);
    expect((await verify(locked)).status).toBe(400);
    const original = await register("resend@example.org");
    const originalCode = lastCode;
    const resend = () => api("/api/auth/resend-otp", { method: "POST", body: {
      challengeId: original.json.data.challengeId,
    } });
    expect((await resend()).status).toBe(429);
    await mongoose.connection.collection("emailchallenges").updateOne(
      { challengeId: original.json.data.challengeId }, { $set: { sentAt: new Date(Date.now() - 61000) } }
    );
    const renewed = await resend();
    expect(renewed.status).toBe(202);
    expect((await verify(original, originalCode)).status).toBe(400);
    const attempts = await Promise.all([verify(renewed), verify(renewed)]);
    expect(attempts.map(x => x.status).sort()).toEqual([200, 400]);
    const account = attempts.find(x => x.status === 200).json.data;
    const signIn = await api("/api/auth/login", { method: "POST", body: {
      email: account.user.email, password: "testing123", role: "admin",
    } });
    expect(signIn.json.data.otpRequired).toBe(true);
    expect((await verify(signIn)).json.data.user.role).toBe("user");
    expect((await api("/api/auth/users/" + account.user.id + "/role", {
      method: "PATCH", token: adminToken, body: { role: "admin" },
    })).status).toBe(404);
  });

  it("starts and renews a Google browser session without a mail service or email challenge", async () => {
    const identity = { sub: "subject", email: "google@example.org", email_verified: true };
    const spy = vi.spyOn(OAuth2Client.prototype, "verifyIdToken").mockResolvedValue({ getPayload: () => identity });
    const googleLogin = () => api("/api/auth/google", {
      method: "POST", body: { credential: "test-token", browserSession: true },
    });
    vi.stubEnv("SMTP_HOST", "");
    try {
      expect((await api("/api/auth/config")).json.data.emailReady).toBe(false);
      const login = await googleLogin();
      expect(spy).toHaveBeenCalledWith({ idToken: "test-token", audience: "test" });
      expect(login.status).toBe(200);
      expect(login.json.data).toMatchObject({
        browserSession: true, user: { role: "user", googleOnly: true, email: identity.email },
      });
      expect(login.json.data.otpRequired).toBeUndefined();
      expect(login.json.data.tokens).toBeUndefined();
      expect(login.cookie).toContain("Max-Age=604800");
      const me = await api("/api/auth/me", { token: login.json.data.token });
      expect(me.json.data.id).toBe(login.json.data.user.id);
      const renewed = await api("/api/auth/refresh", {
        method: "POST", cookie: login.cookie.split(";")[0], body: { browserSession: true },
      });
      expect(renewed.json.data.user.id).toBe(me.json.data.id);
      expect((await googleLogin()).json.data.user.id).toBe(me.json.data.id);
      expect(await mongoose.connection.collection("emailchallenges").findOne({ _id: identity.email })).toBeNull();
    } finally {
      vi.stubEnv("SMTP_HOST", "test");
      spy.mockRestore();
    }
  });

  it("rejects invalid Google credentials, unverified email, identity conflicts, inactive users and admins", async () => {
    const identity = { sub: "another", email: "google@example.org", email_verified: false };
    const googleLogin = () => api("/api/auth/google", { method: "POST", body: { credential: "test-token" } });
    const spy = vi.spyOn(OAuth2Client.prototype, "verifyIdToken")
      .mockRejectedValueOnce(new Error("invalid token")).mockResolvedValue({ getPayload: () => identity });
    try {
      const missing = await api("/api/auth/google", { method: "POST", body: { browserSession: true } });
      expect(missing.status).toBe(400);
      expect(missing.cookie).toBeNull();
      expect(spy).not.toHaveBeenCalled();
      expect((await googleLogin()).status).toBe(401);
      expect((await googleLogin()).status).toBe(403);
      identity.email_verified = true;
      identity.email = "linked@example.org";
      await User.create({ fullName: "Linked", email: identity.email,
        googleId: "linked-account", passwordHash: "disabled", emailVerifiedAt: new Date() });
      expect((await googleLogin()).status).toBe(403);
      identity.sub = "linked-account";
      await User.updateOne({ email: identity.email }, { isActive: false });
      expect((await googleLogin()).status).toBe(403);
      Object.assign(identity, { email: "admin@cinestore.in", sub: "admin-test", hd: "cinestore.in" });
      expect((await googleLogin()).status).toBe(403);
    } finally {
      spy.mockRestore();
    }
  });

  it("links a verified Gmail customer and preserves OTP for password login", async () => {
    const identity = { sub: "gmail-sub", email: "customer@gmail.com", email_verified: true };
    const spy = vi.spyOn(OAuth2Client.prototype, "verifyIdToken").mockResolvedValue({ getPayload: () => identity });
    const googleLogin = () => api("/api/auth/google", { method: "POST", body: { credential: "test-token" } });
    try {
      const credentials = { email: identity.email, password: "testing123" };
      const signup = await api("/api/auth/register", { method: "POST", body: { ...credentials, fullName: "Customer" } });
      const existing = (await verify(signup)).json.data.user;
      const direct = await googleLogin();
      expect(direct.status).toBe(200);
      expect(direct.json.data.user).toMatchObject({ id: existing.id, googleOnly: false });
      const password = await api("/api/auth/login", { method: "POST", body: credentials });
      expect(password.status).toBe(202);
      expect(password.json.data.otpRequired).toBe(true);
      expect(password.json.data.token).toBeUndefined();
      identity.email = "external@example.org";
      identity.sub = "external-sub";
      await User.create({ fullName: "External", email: identity.email, passwordHash: "disabled", emailVerifiedAt: new Date() });
      expect((await googleLogin()).status).toBe(403);
      identity.hd = "example.org";
      expect((await googleLogin()).status).toBe(200);
    } finally {
      spy.mockRestore();
    }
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
    const films = evRes.json.data.events.filter(e => e.category === "movies");
    expect(films.length).toBeGreaterThanOrEqual(30);
    expect(films.every(film => film.posterUrl && film.sourceUrl)).toBe(true);
    // Create local inventory through real admin APIs only inside this isolated database.
    const post = async (path, body) => {
      const response = await api("/api/" + path, { method: "POST", token: adminToken, body });
      expect(response.status, JSON.stringify(response.json)).toBe(201);
      return response.json.data;
    };
    const venue = await post("createVenues", { name: "Test Cinema", city: "Karnataka", address: "MG Road, Bengaluru", description: "Test cinema",
      menu: [{ id: "food-1", name: "Test snack", price: 290 }] });
    expect(venue.menu[0].price).toBe(290);
    const hall = await post("venues/" + venue._id + "/halls", { name: "Screen 1", totalRows: 4, seatsPerRow: 6 });
    await post("halls/" + hall._id + "/seats/generate", { premiumRows: ["A"] });
    const slot = await post("shows", { eventId: films.find(e => e.title === "Ramayana")._id, hallId: hall._id,
      startTime: new Date(Date.now() + 86400000).toISOString(), endTime: new Date(Date.now() + 98100000).toISOString(),
      price: 350, format: "2D" });
    await post("shows/" + slot._id + "/inventory/generate", {});

    const venueRes = await api("/api/getVenues");
    expect(venueRes.status).toBe(200);
    expect(venueRes.json.data.length).toBeGreaterThanOrEqual(1);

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


    expect(bookingRes.json.data.seatIds.sort()).toEqual(holdSeatIds.sort());
    const order = await api("/api/payments/order", { method: "POST", token: userToken, body: { bookingId: createdBookingId } });
    expect(order.status, JSON.stringify(order.json)).toBe(200);
    const { orderId, amount } = order.json.data;
    expect(amount).toBe(Math.round(bookingRes.json.data.totalAmount * 100));
    const id = orderId.replace("order_", "pay_");
    const verify = (signature) => api("/api/payments/process", {
      method: "POST", token: userToken,
      body: { bookingId: createdBookingId, razorpay_payment_id: id, razorpay_order_id: orderId, razorpay_signature: signature },
    });
    expect((await verify("0".repeat(64))).status).toBe(400);
    const signature = createHmac("sha256", "integration-only").update(orderId + "|" + id).digest("hex");
    gatewayOverride = { amount: amount + 1 };
    expect((await verify(signature)).status).toBe(400);
    gatewayOverride = { status: "authorized", captured: false };
    expect((await verify(signature)).status).toBe(409);
    gatewayOverride = {};
    const [payRes, retry] = await Promise.all([verify(signature), verify(signature)]);
    expect(retry.status, JSON.stringify(retry.json)).toBe(200);
    expect(retry.json.data.payment._id).toBe(payRes.json.data.payment._id);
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
    expect((await api("/api/payments/my", { token: userToken })).json.data[0].status).toBe("refunded");
    const after = await api("/api/shows/" + firstShowId + "/seats");
    expect(after.json.data.filter(s => holdSeatIds.includes(s.seatId._id)).every(s => s.status === "AVAILABLE")).toBe(true);
  });

  it("makes competing holds exclusive and rolls back a partial hold", async () => {
    const [first, second] = holdSeatIds;
    const reserve = (token, seatIds, action = "hold") => api("/api/inventory/" + action, {
      method: "POST", token, body: { showId: firstShowId, seatIds },
    });
    expect((await reserve(null, [first])).status).toBe(401);
    const attempts = await Promise.all([reserve(userToken, [first]), reserve(adminToken, [first])]);
    expect(attempts.map(r => r.status).sort()).toEqual([200, 409]);
    const [owner, other] = attempts[0].status === 200 ? [userToken, adminToken] : [adminToken, userToken];
    expect((await reserve(other, [second, first])).status).toBe(409);
    expect((await reserve(other, [first], "release")).status).toBe(409);
    const show = (await api("/api/shows/" + firstShowId)).json.data;
    const book = (seatIds, token = other, eventId = show.eventId) => api("/api/bookings", {
      method: "POST", token, body: { eventId, showId: firstShowId, seatIds },
    });
    expect((await book([first])).status).toBe(409);
    expect((await book([], owner)).status).toBe(400);
    expect((await book([first], owner, new mongoose.Types.ObjectId())).status).toBe(409);
    expect((await reserve(other, [second])).status).toBe(200);
    expect((await reserve(other, [second], "release")).status).toBe(200);
    expect((await reserve(owner, [first], "release")).status).toBe(200);
  });

  it("verifies raw webhooks and refunds late captures without releasing another customer's seats", async () => {
    const { eventId } = (await api("/api/shows/" + firstShowId)).json.data;
    const body = { eventId, showId: firstShowId, seatIds: holdSeatIds };
    const hold = token => api("/api/inventory/hold", { method: "POST", token, body });
    expect((await hold(userToken)).status).toBe(200);
    const invalid = await api("/api/bookings", {
      method: "POST", token: userToken, body: { ...body, foodAddons: [{ id: "unknown", quantity: 1 }] },
    });
    expect(invalid.status).toBe(400);
    const booking = (await api("/api/bookings", {
      method: "POST", token: userToken, body: { ...body, foodAddons: [{ id: "food-1", quantity: 1, price: 0 }] },
    })).json.data;
    expect(booking.foodAddons[0].price).toBe(290);
    const create = () => api("/api/payments/order", {
      method: "POST", token: userToken, body: { bookingId: booking._id },
    });
    vi.stubEnv("RAZORPAY_KEY_ID", "rzp_live_rejected");
    const unavailable = await api("/api/payments/config", { token: userToken });
    expect(unavailable.status).toBe(503);
    expect(unavailable.json.message).toContain("Razorpay test keys");
    expect((await create()).status).toBe(503);
    vi.stubEnv("RAZORPAY_KEY_ID", "rzp_test_integration");
    const { orderId } = (await create()).json.data;
    expect((await create()).json.data.orderId).toBe(orderId);
    const cancelled = await api("/api/bookings/" + booking._id + "/cancel", { method: "PATCH", token: userToken });
    expect(cancelled.status).toBe(200);
    expect((await hold(adminToken)).status).toBe(200);
    const entity = { order_id: orderId, id: orderId.replace("order_", "pay_") };
    const raw = JSON.stringify({ event: "payment.captured", payload: { payment: { entity } } }, null, 2);
    const notify = secret => fetch(baseUrl + "/api/payments/webhook", {
      method: "POST", body: raw, headers: {
        "Content-Type": "application/json",
        "X-Razorpay-Signature": createHmac("sha256", secret).update(raw).digest("hex"),
      },
    });
    expect((await notify("wrong")).status).toBe(400);
    expect((await notify("webhook-test")).status).toBe(200);
    expect((await notify("webhook-test")).status).toBe(200);
    const payments = (await api("/api/payments/my", { token: userToken })).json.data;
    const matches = payments.filter(p => p.bookingId === booking._id);
    expect(matches).toHaveLength(1);
    expect(matches[0].status).toBe("refunded");
    expect((await api("/api/inventory/release", { method: "POST", token: adminToken, body })).status).toBe(200);
  });

  it('runs bounded admin races without touching published inventory',async()=>{
    const path='/api/admin/simulations';
    const body={seat:'B7',count:20,mode:'single'};
    const seats=()=>api('/api/shows/'+firstShowId+'/seats');
    const before=await seats();
    expect((await api(path,{method:'POST',body,token:userToken})).status).toBe(403);
    expect((await api(path,{method:'POST',body:{...body,count:101},token:adminToken})).status).toBe(400);
    for(const mode of ['single','overlap','separate']){
      const token=adminToken;
      const job=await api(path,{method:'POST',token,body:{...body,mode,count:mode==='single'?100:2}});
      expect(job.status).toBe(202);
      let data=job.json.data;
      for(let i=0;i<100 && data.state==='running';i++){
        await new Promise(resolve=>setTimeout(resolve,30));
        data=(await api(path+'/'+data.id,{token})).json.data;
      }
      expect(data.verified).toBe(true);
      expect(data.results.filter(s=>s==='held')).toHaveLength(mode==='separate'?2:1);
    }
    expect((await seats()).json.data).toEqual(before.json.data);
  },15000);

  async function groupSetup(){
    const {signAuthToken}=await import('../../src/middleware/auth.middleware.js');
    const guest=signAuthToken(await User.create({email: new mongoose.Types.ObjectId()+'@group.test',
      fullName:'Guest User',passwordHash:'unused',emailVerifiedAt:new Date()}));
    const eventId=(await api('/api/shows/'+firstShowId)).json.data.eventId;
    const create=await api('/api/groups',{token:userToken,method:'POST',body:{eventId}});
    expect(create.status,JSON.stringify(create.json)).toBe(201);
    const path='/api/groups/'+create.json.data.code;
    const request=(token,op='',body={})=>api(path+op,op?{token,body,method:'POST'}:{token});
    expect((await request(guest)).json.data.members).toBeUndefined();
    expect((await request(guest,'/vote')).status).toBe(403);
    expect((await request(guest,'/join')).status).toBe(200);
    expect((await request(guest,'/lock')).status).toBe(403);
    const vote={budget:400,showId:firstShowId};
    await request(userToken,'/vote',vote);
    await request(guest,'/vote',{...vote,budget:10});
    expect((await request(userToken,'/suggest')).json.data).toBeNull();
    await request(guest,'/vote',vote);
    const room=(await request(userToken)).json.data;
    const block=(await request(userToken,'/suggest')).json.data;
    expect(block.amount).toBe(354.5);
    const chosen={seats:block.seats.map(s=>s.id),amount:block.amount,revision:room.revision,showId:firstShowId};
    expect((await request(userToken,'/lock',{...chosen,amount:1})).status).toBe(409);
    const locked=await request(userToken,'/lock',chosen);
    expect(locked.status,JSON.stringify(locked.json)).toBe(200);
    expect(locked.json.data.stage).toBe('checkout');
    async function proof(token){
      const bookingId=(await request(token)).json.data.bookingId;
      const order=await api('/api/payments/order',{token,body:{bookingId},method:'POST'});
      const {orderId}=order.json.data;
      const id=orderId.replace('order_','pay_');
      const signature=createHmac('sha256','integration-only').update(orderId+'|'+id).digest('hex');
      return ()=>api('/api/payments/process',{token,method:'POST',body:{bookingId,
        razorpay_payment_id:id,razorpay_order_id:orderId,razorpay_signature:signature}});
    }
    return {guest,request,hostPay:await proof(userToken),guestPay:await proof(guest),chosen,code:room.code};
  }

  it('waits for both verified shares, issues individual tickets and tolerates replay',async()=>{
    const {request,hostPay,guestPay,guest}=await groupSetup();
    const first=await hostPay();
    expect(first.status,JSON.stringify(first.json)).toBe(200);
    expect(first.json.data.booking.status).toBe('pending');
    expect((await hostPay()).json.data.booking.status).toBe('pending');
    expect((await guestPay()).json.data.booking.status).toBe('confirmed');
    expect((await request(userToken)).json.data.bookingStatus).toBe('confirmed');
    expect((await request(guest)).json.data.bookingStatus).toBe('confirmed');
  });

  it('cancels every group share from a pending ticket and releases the complete block',async()=>{
    const {request,hostPay,guest,chosen}=await groupSetup();
    const {bookingId}= (await request(guest)).json.data;
    const wrong=await api('/api/payments/order',{token:userToken,method:'POST',body:{bookingId}});
    expect(wrong.status).toBe(403);
    await hostPay();
    const cancel=await api('/api/bookings/'+bookingId+'/cancel',{token:guest,method:'PATCH'});
    expect(cancel.json.data.status).toBe('cancelled');
    expect((await request(userToken)).json.data.paymentStatus).toBe('refunded');
    const seats=(await api('/api/shows/'+firstShowId+'/seats')).json.data;
    expect(seats.filter(s=>chosen.seats.includes(s.seatId._id)&&s.status==='AVAILABLE')).toHaveLength(2);
  });

  it('commits simultaneous share callbacks once',async()=>{
    const {request,hostPay,guestPay}=await groupSetup();
    const responses=await Promise.all([hostPay(),guestPay(),hostPay()]);
    expect(responses.map(r=>r.status)).toEqual([200,200,200]);
    expect((await request(userToken)).json.data.stage).toBe('confirmed');
  });

  it('expires the entire group, releases seats and refunds paid and late shares',async()=>{
    const {request,hostPay,guestPay,chosen,code,guest}=await groupSetup();
    await hostPay();
    const {Room}=await import('../../src/modules/group/room.js');
    await Room.updateOne({code},{deadline:new Date(0)});
    const {maintainGroups}=await import('../../src/modules/group/maintenance.js');
    await maintainGroups();
    expect((await request(userToken)).json.data.paymentStatus).toBe('refunded');
    expect((await guestPay()).status).toBe(409);
    expect((await request(guest)).json.data.paymentStatus).toBe('refunded');
    const seats=(await api('/api/shows/'+firstShowId+'/seats')).json.data;
    expect(seats.filter(s=>chosen.seats.includes(s.seatId._id)&&s.status==='AVAILABLE')).toHaveLength(2);
  });

  it("restores verified browser sessions for seven days, rotates cookies and revokes on logout", async () => {
    const email = "remember@example.org";
    const signup = await api("/api/auth/register", { method: "POST", body: {
      fullName: "Remember Test", email, password: "originalpassword",
    } });
    const post = (path, cookie, extra) => api("/api/auth/" + path, {
      method: "POST", cookie: cookie?.split(";")[0], body: { browserSession: true, ...extra },
    });
    expect((await post("refresh")).status).toBe(401);
    const login = await post("verify-otp", null, { challengeId: signup.json.data.challengeId, code: lastCode });
    expect(login.status).toBe(200);
    expect(login.cookie).toContain("Max-Age=604800");
    expect(login.cookie).toContain("HttpOnly");
    expect(login.cookie).toContain("SameSite=Strict");
    expect(login.cookie).toContain("Path=/api/auth");
    expect(login.cache).toContain("no-store");
    expect(login.json.data.tokens).toBeUndefined();
    await User.updateOne({ email }, { lastLogin: new Date(Date.now() - 6 * 86400000) });
    const renewed = await post("refresh", login.cookie);
    expect(renewed.status).toBe(200);
    expect(renewed.json.data).toMatchObject({ browserSession: true, user: { email } });
    expect(renewed.json.data.tokens).toBeUndefined();
    expect(renewed.cookie).not.toBe(login.cookie);
    expect((await post("refresh", login.cookie)).status).toBe(401);
    const me = () => api("/api/auth/me", { token: renewed.json.data.token });
    expect((await me()).status).toBe(200);
    await User.updateOne({ email }, { lastLogin: new Date(Date.now() - 8 * 86400000) });
    expect((await post("refresh", renewed.cookie)).status).toBe(401);
    const logout = await post("logout", renewed.cookie);
    expect(logout.cookie).toContain("Expires=Thu, 01 Jan 1970");
    expect((await me()).status).toBe(401);
    expect((await User.findOne({ email }).select("+refreshToken")).refreshToken).toBeUndefined();
  });

  it("supports profile edits, refresh rotation, and password invalidation", async () => {
    const register = await api("/api/auth/register", { method: "POST", body: {
      fullName: "Profile Test", email: "profile@example.org", password: "originalpassword", role: "admin",
    } });
    const { token, tokens } = (await verify(register)).json.data;
    const profile = await api("/api/auth/profile", { method: "PUT", token, body: { fullName: "New Name", role: "admin" } });
    expect(profile.json.data).toMatchObject({ fullName: "New Name", role: "user" });
    const refresh = refreshToken => api("/api/auth/refresh", { method: "POST", body: { refreshToken } });
    const rotated = await refresh(tokens.refreshToken);
    expect(rotated.status).toBe(200);
    expect((await refresh(tokens.refreshToken)).status).toBe(401);
    const changed = await api("/api/auth/password/change", { method: "POST", token, body: {
      currentPassword: "originalpassword", newPassword: "differentpassword", confirmPassword: "differentpassword",
    } });
    expect(changed.status).toBe(200);
    expect((await api("/api/auth/me", { token })).status).toBe(401);
    expect((await refresh(rotated.json.data.refreshToken)).status).toBe(401);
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

    const eventResponse = await api("/api/createEvents", {
      method: "POST", token: adminToken, body: {
        title: "Evening concert", category: "concerts", dateLocation: "Schedule pending",
        city: "Karnataka", duration: 120, language: "Hindi, English", organizer: "Test",
        hostname: "Test host", description: "Live music", posterUrl: "https://example.org/poster",
      },
    });
    expect(eventResponse.status).toBe(201);
    const eventId = eventResponse.json.data._id;
    const updated = await api("/api/updateEvents/" + eventId, {
      method: "PUT", token: adminToken, body: { title: "Evening jazz" },
    });
    expect(updated.status).toBe(200);
    const list = await api("/api/getEvents?limit=50");
    expect(list.json.data.events.some(e => e.title === "Evening jazz")).toBe(true);

    const showCreate = await api("/api/shows", {
      method: "POST",
      token: adminToken,
      body: {
        eventId,
        hallId,
        startTime: new Date(Date.now() + 86400000).toISOString(),
        endTime: new Date(Date.now() + 93600000).toISOString(),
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
    const remove = path => api(path, { method: "DELETE", token: adminToken });
    expect((await remove("/api/deleteVenues/" + venueId)).status).toBe(409);
    expect((await remove("/api/deleteEvents/" + eventId)).status).toBe(409);
    expect((await remove("/api/shows/" + showId)).status).toBe(200);
    expect((await remove("/api/deleteEvents/" + eventId)).status).toBe(200);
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
