import { randomBytes, randomInt, createHmac } from "node:crypto";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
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
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, GOOGLE_CLIENT_ID } = process.env;
  return { emailReady: Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS), googleClientId: GOOGLE_CLIENT_ID?.trim() || "" };
}

export async function verifyGoogle(credential) {
  const audience = authConfig().googleClientId;
  if (!audience) throw authError("Google sign-in has not been configured.", 503);
  if (typeof credential !== "string" || !credential || credential.length > 10000) throw authError("Invalid Google credential.", 400);
  let payload;
  try {
    const ticket = await google.verifyIdToken({ idToken: credential, audience });
    payload = ticket.getPayload();
  } catch {
    throw authError("Google sign-in failed. Try signing in again.", 401);
  }
  if (!payload?.sub || !payload.email || payload.email_verified !== true) throw authError("A verified Google email is required.", 403);
  return { email: payload.email.trim().toLowerCase(), googleId: payload.sub, fullName: payload.name?.trim() || payload.email.split("@")[0] };
}

export async function sendCode(email, pending) {
  if (!authConfig().emailReady) throw authError("Email verification is unavailable. Configure SMTP in backend/.env.", 503);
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
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM, SMTP_PORT } = process.env;
  const port = Number(SMTP_PORT || 587);
  try {
    const mailer = nodemailer.createTransport({
      host: SMTP_HOST, port, secure: port === 465, requireTLS: true,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    });
    await mailer.sendMail({
      from: SMTP_FROM || SMTP_USER, to: { address: email }, subject: "Your CINESTHETIC verification code",
      text: "Your CINESTHETIC code is " + code + ". It expires in five minutes. Never share it with anyone. Ignore this email if you did not request it.",
    });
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
