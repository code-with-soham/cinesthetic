import simulationRoutes from "./modules/inventory/simulation.routes.js";
import groupRoutes from "./modules/group/group.routes.js";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import mongoose from "mongoose";
import { venueRoutes } from "./routes/venueRoutes.js";
import { eventRoutes } from "./routes/eventRoutes.js";
import { showRoutes } from "./routes/showRoutes.js";
import inventoryRoutes from "./modules/inventory/inventory.routes.js";
import hallRoutes from "./modules/hall/hall.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import bookingRoutes from "./modules/booking/booking.routes.js";
import { hasTestKeys } from "./modules/payment/razorpay.js";
import { webhook } from "./modules/payment/payment.service.js";
import paymentRoutes from "./modules/payment/payment.routes.js";
import reviewRoutes from "./modules/review/review.routes.js";
import metadataRoutes from "./modules/metadata/routes.js";
import { metadataProvider } from "./modules/metadata/tmdbProvider.js";
import { optionalAuthenticate } from "./middleware/auth.middleware.js";
import { isRedisConfigured, isRedisFallback } from "./config/redis.js";

const app = express();
// Render terminates TLS at its proxy. Rate-limit sign-ins by client IP.
if (process.env.RENDER === "true") app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

function getAllowedOrigins() {
  const raw = [
    process.env.APP_URL,
    process.env.FRONTEND_URL,
    ...(process.env.ALLOWED_ORIGINS || "").split(","),
  ]
    .map((v) => String(v || "").trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (process.env.NODE_ENV !== "production") {
    raw.push(
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:4173"
    );
  }
  return new Set(raw);
}

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const allowed = getAllowedOrigins();
      const normalized = origin.replace(/\/+$/, "");
      if (allowed.has(normalized)) {
        return callback(null, true);
      }
      if (process.env.NODE_ENV !== "production" && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.post("/api/payments/webhook", express.raw({ type: "application/json" }), webhook);
app.use(express.json({ limit: "512kb" }));

// Populate req.user whenever a valid Bearer JWT is supplied
app.use("/api", optionalAuthenticate);

app.use("/api/admin/simulations", simulationRoutes);
app.use("/api/groups", groupRoutes);
// Core Backend Routes
app.use("/api/auth", authRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/metadata", metadataRoutes);

app.use("/api", venueRoutes);
app.use("/api", eventRoutes);
app.use("/api", showRoutes);
app.use("/api", inventoryRoutes);
app.use("/api", hallRoutes);

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    environment: process.env.NODE_ENV || "development",
    dbConnected: mongoose.connection.readyState === 1,
    redisConfigured: isRedisConfigured(),
    redisMode: isRedisFallback() ? "in-memory-fallback" : "redis",
    razorpayTestConfigured: hasTestKeys(),
    tmdbConfigured: metadataProvider.isConfigured(),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api", (_req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// Global JSON error handler
app.use((err, _req, res, _next) => {
  if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request payload too large",
    });
  }
  if (err?.message === "Origin not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: err.message,
    });
  }
  const status = err?.statusCode || (err?.name === "CastError" || err?.name === "ValidationError" ? 400 : 500);
  if (status >= 500 && !err.expose) {
    console.error("Unhandled Express error", err);
  }
  return res.status(status).json({
    success: false,
    message: status >= 500 && !err.expose ? "Internal Server Error" : (err?.message || "Request failed"),
  });
});

export default app;
