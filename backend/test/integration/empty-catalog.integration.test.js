import http from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../../src/app.js";

let mongoServer;
let httpServer;
let baseUrl;

async function getJson(path) {
  const res = await fetch(`${baseUrl}${path}`);
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

describe("CINESTHETIC Empty Catalogue & Database Error Resilience", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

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

  it("returns HTTP 200 with empty arrays when database collections are empty", async () => {
    const eventsRes = await getJson("/api/getEvents?limit=150");
    expect(eventsRes.status).toBe(200);
    expect(eventsRes.json.success).toBe(true);
    expect(eventsRes.json.data.events).toEqual([]);
    expect(eventsRes.json.data.totalCount).toBe(0);

    const venuesRes = await getJson("/api/getVenues");
    expect(venuesRes.status).toBe(200);
    expect(venuesRes.json.success).toBe(true);
    expect(venuesRes.json.data).toEqual([]);

    const hallsRes = await getJson("/api/halls");
    expect(hallsRes.status).toBe(200);
    expect(hallsRes.json.success).toBe(true);
    expect(hallsRes.json.data).toEqual([]);

    const showsRes = await getJson("/api/shows");
    expect(showsRes.status).toBe(200);
    expect(showsRes.json.success).toBe(true);
    expect(showsRes.json.data).toEqual([]);

    const reviewsRes = await getJson("/api/reviews");
    expect(reviewsRes.status).toBe(200);
    expect(reviewsRes.json.success).toBe(true);
    expect(reviewsRes.json.data).toEqual([]);
  });

  it("returns HTTP 400 on malformed ObjectId instead of HTTP 500", async () => {
    const res = await getJson("/api/events/not-a-valid-object-id");
    expect(res.status).toBe(400);
    expect(res.json.success).toBe(false);
  });
});
