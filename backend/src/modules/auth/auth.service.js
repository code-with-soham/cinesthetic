import crypto from "node:crypto";
import { User } from "./user.model.js";
import { signAuthToken, revokeAuthToken } from "../../middleware/auth.middleware.js";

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

function makeAuthError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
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
  if (String(password).length < 6) {
    throw makeAuthError("Password must be at least 6 characters", 400);
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw makeAuthError("An account with this email already exists", 409);
  }

  const user = await User.create({
    fullName: trimmedName,
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    role: "user", // Public registration always assigns 'user' role
    phone: String(phone || "").trim(),
  });

  const token = signAuthToken(user);
  return {
    user: user.toSafeJSON(),
    token,
  };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw makeAuthError("Email and password are required", 400);
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw makeAuthError("Invalid email or password", 401);
  }

  const token = signAuthToken(user);
  return {
    user: user.toSafeJSON(),
    token,
  };
}

export function logoutUser(token) {
  revokeAuthToken(token);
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

export async function updateUserRole(userId, role) {
  if (!["user", "admin"].includes(role)) {
    throw makeAuthError("Role must be 'user' or 'admin'", 400);
  }
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { role } },
    { new: true }
  );
  if (!user) {
    throw makeAuthError("User not found", 404);
  }
  return user.toSafeJSON();
}
