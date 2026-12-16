import { authError as makeAuthError, sendCode, consumeCode, verifyGoogle } from "./verification.js";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { User } from "./user.model.js";
import { signAuthToken } from "../../middleware/auth.middleware.js";

export const SESSION_TTL_MS = 7 * 86400000;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, originalHex] = storedHash.split(":");
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

async function passwordMatches(password, hash) {
  if (typeof password !== "string") return false;
  return hash?.startsWith("$2") ? bcrypt.compare(password, hash) : verifyPassword(password, hash);
}

export async function registerUser({ fullName, email, password, phone = "" }) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const trimmedName = String(fullName || "").trim();

  if (!trimmedName || !normalizedEmail || !password) {
    throw makeAuthError("Full name, email, and password are required", 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw makeAuthError("Please provide a valid email address", 400);
  }
  if (typeof password !== "string" || password.length < 8 || trimmedName.length < 2) {
    throw makeAuthError("Name must have 2+ characters and password at least 8", 400);
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw makeAuthError("An account with this email already exists", 409);
  }

  if (trimmedName.length > 100 || (phone && (typeof phone !== "string" || !/^\+?[\d -]{10,18}$/.test(phone.trim())))) {
    throw makeAuthError("Check your name and phone number.", 400);
  }
  return sendCode(normalizedEmail, {
    fullName: trimmedName, passwordHash: hashPassword(password), phone: String(phone || "").trim(),
  });
}

export async function loginUser({ email, password, expectedRole }) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw makeAuthError("Email and password are required", 400);
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user || !await passwordMatches(password, user.passwordHash)) {
    throw makeAuthError("Invalid email or password", 401);
  }

  if (!user.isActive) throw makeAuthError("Account is inactive", 403);
  if (expectedRole && expectedRole !== user.role) throw makeAuthError("Select the correct account tab.", 403);
  if (user.role === "admin") return createSession(user);
  return sendCode(user.email, { userId: user.id, version: user.tokenVersion });
}

export async function googleLogin({ credential }, browserSession = false) {
  const { email, googleId, fullName, canLinkByEmail } = await verifyGoogle(credential);
  const unavailable = () => makeAuthError("Google sign-in is unavailable for this account.", 403);
  let user = await User.findOne({ $or: [{ googleId }, { email }] });
  try {
    if (!user) {
      user = await User.create({
        email, googleId, fullName, googleOnly: true, role: "user", emailVerifiedAt: new Date(),
        passwordHash: hashPassword(crypto.randomBytes(48).toString("hex")),
      });
    } else {
      if (!user.isActive || user.role !== "user" || user.email !== email ||
          (user.googleId && user.googleId !== googleId)) throw unavailable();
      if (!user.googleId) {
        if (!canLinkByEmail || !user.emailVerifiedAt) {
          throw makeAuthError("Use email and password to sign in to your existing account.", 403);
        }
        // Only one Google identity can claim an existing verified customer account.
        user = await User.findOneAndUpdate({
          _id: user._id, email, googleId: null, isActive: true, role: "user", tokenVersion: user.tokenVersion,
        }, { $set: { googleId } }, { returnDocument: "after" });
        if (!user) throw unavailable();
      }
    }
  } catch (err) {
    if (err.code === 11000) throw unavailable();
    throw err;
  }
  return createSession(user, { browserSession });
}

export async function verifyOtp(input, browserSession = false) {
  const { userId, version, email, fullName, passwordHash, phone, googleId } = await consumeCode(input);
  let user;
  try {
    if (userId) {
      user = await User.findOne({ _id: userId, email, isActive: true, role: "user" });
      if (!user || user.tokenVersion !== version || (googleId && user.googleId && user.googleId !== googleId)) {
        throw makeAuthError("Account changed. Sign in again.", 403);
      }
      if (googleId) user.googleId = googleId;
      user.emailVerifiedAt = new Date();
      await user.save();
    } else {
      user = await User.create({ email, fullName, phone, passwordHash, googleId, googleOnly: Boolean(googleId), role: "user", emailVerifiedAt: new Date() });
    }
  } catch (err) {
    if (err.code === 11000) throw makeAuthError("Account already registered. Please sign in.", 409);
    throw err;
  }
  return createSession(user, { browserSession });
}

export async function logoutUser(userId, refreshToken) {
  // A customer can sign out even if their short-lived access token has expired.
  const filter = userId ? { _id: userId } : refreshToken && { refreshToken: digest(refreshToken), role: "user" };
  if (filter) await User.updateOne(filter, { $unset: { refreshToken: 1 }, $inc: { tokenVersion: 1 } });
  return { revoked: true };
}

export async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw makeAuthError("User not found", 404);
  }
  return user.toSafeJSON();
}

export async function toggleSavedItem(userId, itemId) {
  const user = await User.findById(userId);
  if (!user) {
    throw makeAuthError("User not found", 404);
  }
  const cleanId = String(itemId || "").trim();
  if (!cleanId) {
    throw makeAuthError("Item ID is required", 400);
  }

  const exists = user.savedItemIds.includes(cleanId);
  if (exists) {
    user.savedItemIds = user.savedItemIds.filter((id) => id !== cleanId);
  } else {
    user.savedItemIds.push(cleanId);
  }
  await user.save();
  return user.savedItemIds;
}

export async function listAllUsers() {
  const users = await User.find({}).sort({ createdAt: -1 });
  return users.map((u) => u.toSafeJSON());
}


function digest(value) {
  return crypto.createHash("sha256").update("verified-session:" + value).digest("hex");
}

async function createSession(user, { previousHash, browserSession } = {}) {
  const refreshToken = crypto.randomBytes(48).toString("hex");
  const filter = { _id: user._id, role: user.role, tokenVersion: user.tokenVersion, isActive: { $ne: false } };
  if (previousHash) filter.refreshToken = previousHash;
  const updated = await User.findOneAndUpdate(filter, {
    $set: { refreshToken: digest(refreshToken), lastLogin: new Date() },
  }, { returnDocument: "after" });
  if (!updated) throw makeAuthError("Session expired", 401);
  const accessToken = signAuthToken(updated, browserSession);
  return { user: updated.toSafeJSON(), token: accessToken, tokens: { accessToken, refreshToken } };
}

export async function refreshSession(token, browserSession = false) {
  if (typeof token !== "string" || !token) throw makeAuthError("Refresh token required", 400);
  const refreshToken = digest(token);
  const user = await User.findOne({ refreshToken, lastLogin: { $gt: new Date(Date.now() - SESSION_TTL_MS) } });
  if (!user || (browserSession && (user.role !== "user" || !user.emailVerifiedAt))) {
    throw makeAuthError("Invalid or expired refresh token", 401);
  }
  return createSession(user, { previousHash: refreshToken, browserSession });
}

export async function updateProfile(id, { fullName, phone }) {
  const user = await User.findById(id);
  if (fullName !== undefined) {
    if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.length > 100) {
      throw makeAuthError("Enter a name between 2 and 100 characters", 400);
    }
    user.fullName = fullName.trim();
  }
  if (phone !== undefined) {
    if (typeof phone !== "string" || (phone && !/^\+?[\d -]{10,18}$/.test(phone))) throw makeAuthError("Invalid phone number", 400);
    user.phone = phone.trim();
  }
  await user.save();
  return user.toSafeJSON();
}

export async function changePassword(id, { currentPassword, newPassword, confirmPassword }) {
  if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword !== confirmPassword) {
    throw makeAuthError("Passwords must match and have at least 8 characters", 400);
  }
  const user = await User.findById(id);
  if (!await passwordMatches(currentPassword, user.passwordHash)) throw makeAuthError("Incorrect password", 401);
  user.passwordHash = hashPassword(newPassword);
  user.tokenVersion += 1;
  user.refreshToken = undefined;
  await user.save();
}

// Optional bootstrap for an existing database. Never promote an existing customer by email.
export async function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email && !password) return;
  if (!email || !password || password.length < 8) {
    throw new Error("Configure ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters) together");
  }
  const existing = await User.findOne({ email });
  if (existing?.role === "admin") return;
  if (existing) throw new Error("ADMIN_EMAIL belongs to an existing customer");
  await User.create({ email, fullName: "System Administrator", role: "admin", passwordHash: hashPassword(password) });
}
