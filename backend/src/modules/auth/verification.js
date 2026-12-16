import { randomBytes, randomInt, createHmac } from "node:crypto";
import mongoose from "mongoose";
import { deliverCode, emailReady } from "./mail.js";
import { OAuth2Client } from "google-auth-library";

const google = new OAuth2Client();
const ephemeralKey = randomBytes(32);
const challengeSchema = new mongoose.Schema({
  _id: String, // Normalized email, one outstanding challenge per address.
  challengeId: { type: String, unique: true },
  digest: String,
  pending: mongoose.Schema.Types.Mixed,
  attempts: Number,
  sentAt: Date,
  expiresAt: { type: Date, expires: 0 },
}, { versionKey: false });
const Challenge = mongoose.model("EmailChallenge", challengeSchema);

export function authError(message, statusCode) {
  return Object.assign(new Error(message), { statusCode, expose: true });
}

function digest(id, code) {
  const key = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || ephemeralKey;
  return createHmac("sha256", key).update("email-otp:" + id + ":" + code).digest("hex");
}

export function authConfig() {
  return { emailReady: emailReady(), googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || "" };
}

export async function verifyGoogle(credential) {
  const audience = authConfig().googleClientId;
  if (!audience) throw authError("Google sign-in has not been configured.", 503);
  if (typeof credential !== "string" || !credential.trim() || credential.length > 10000) {
    throw authError("Select a Google account to continue.", 400);
  }
  let payload;
  try {
    const ticket = await google.verifyIdToken({ idToken: credential, audience });
    payload = ticket.getPayload();
  } catch {
    throw authError("Google sign-in failed. Try signing in again.", 401);
  }
  const email = typeof payload?.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (typeof payload?.sub !== "string" || !payload.sub || !email || payload.email_verified !== true) {
    throw authError("A verified Google email is required.", 403);
  }
  return {
    email,
    googleId: payload.sub,
    fullName: payload.name?.trim() || email.split("@")[0],
    // Google may have verified a third-party address before its ownership changed.
    canLinkByEmail: email.endsWith("@gmail.com") || Boolean(payload.hd),
  };
}

export async function sendCode(email, pending) {
  if (!authConfig().emailReady) throw authError("Email verification is currently unavailable. Please try again later.", 503);
  // Only simple mailboxes can be recipients. Reject address lists and header characters.
  if (email.length > 254 || !/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) throw authError("Enter a valid email address.", 400);
  const challengeId = randomBytes(24).toString("hex");
  const code = String(randomInt(1000000)).padStart(6, "0");
  const now = Date.now();
  const expiresAt = new Date(now + 5 * 60000);
  try {
    await Challenge.updateOne({ _id: email, sentAt: { $lte: new Date(now - 60000) } }, {
      $set: { challengeId, pending, digest: digest(challengeId, code), attempts: 0, sentAt: new Date(now), expiresAt },
    }, { upsert: true });
  } catch (err) {
    if (err.code === 11000) throw authError("Wait one minute before requesting another code.", 429);
    throw err;
  }
  try {
    await deliverCode(email, code);
  } catch {
    await Challenge.deleteOne({ challengeId });
    throw authError("We could not deliver your code. Check the email address and mail configuration.", 503);
  }
  return { otpRequired: true, challengeId, email, expiresAt };
}

function validChallenge(challengeId) {
  if (typeof challengeId !== "string" || !/^[a-f0-9]{48}$/.test(challengeId)) throw authError("Invalid verification request.", 400);
  return { challengeId, expiresAt: { $gt: new Date() }, attempts: { $lt: 5 } };
}

export async function resendCode({ challengeId }) {
  const previous = await Challenge.findOne(validChallenge(challengeId));
  if (!previous) throw authError("Code expired. Start again.", 400);
  return sendCode(previous._id, previous.pending);
}

export async function consumeCode({ challengeId, code }) {
  const filter = validChallenge(challengeId);
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) throw authError("Enter the six-digit code.", 400);
  const record = await Challenge.findOneAndDelete({ ...filter, digest: digest(challengeId, code) });
  if (!record) {
    await Challenge.updateOne(filter, { $inc: { attempts: 1 } });
    throw authError("Invalid or expired code. After five attempts, start again.", 400);
  }
  return { email: record._id, ...record.pending };
}
