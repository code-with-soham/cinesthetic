import jwt from "jsonwebtoken";
import "../config/env.js";

const DEV_FALLBACK_SECRET = "cinesthetic-dev-jwt-secret-change-in-production";
const revokedTokens = new Set();

function getJwtSecret() {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be set in production");
  }
  return DEV_FALLBACK_SECRET;
}

export function signAuthToken(user) {
  const payload = {
    sub: String(user._id),
    email: user.email,
    role: user.role,
    fullName: user.fullName,
  };
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

export function verifyAuthToken(token) {
  if (!token || revokedTokens.has(token)) return null;
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    return {
      id: decoded.sub,
      _id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      fullName: decoded.fullName,
    };
  } catch {
    return null;
  }
}

export function revokeAuthToken(token) {
  if (token) {
    revokedTokens.add(token);
  }
}

export function extractBearerToken(req) {
  const authHeader = req.headers?.authorization;
  if (!authHeader || typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

/**
 * Populates req.user when a valid Bearer JWT is provided without blocking unauthenticated requests.
 */
export function optionalAuthenticate(req, _res, next) {
  const token = extractBearerToken(req);
  if (token) {
    const user = verifyAuthToken(token);
    if (user) {
      req.user = user;
      req.authToken = token;
    }
  }
  next();
}

export function authenticate(req, res, next) {
  if (!req.user) {
    const token = extractBearerToken(req);
    if (token) {
      const user = verifyAuthToken(token);
      if (user) {
        req.user = user;
        req.authToken = token;
      }
    }
  }

  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required",
    });
  }

  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required",
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access is required",
    });
  }

  next();
}
