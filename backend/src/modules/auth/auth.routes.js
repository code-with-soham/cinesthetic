import { Router } from "express";
import {
  register,
  login,
  getMe,
  toggleSaved,
  getUsers,
} from "./auth.controller.js";
import { authenticate, requireAdmin } from "../../middleware/auth.middleware.js";

import * as service from "./auth.service.js";

import { authConfig, resendCode } from "./verification.js";
import { rateLimit } from "express-rate-limit";

const router = Router();
const cookieName = "cinesthetic_session";
const cookieOptions = {
  path: "/api/auth",
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
};

function sessionCookie(req) {
  const entry = req.headers.cookie?.split(";").map(value => value.trim())
    .find(value => value.startsWith(cookieName + "="));
  const value = entry?.slice(cookieName.length + 1);
  return /^[a-f0-9]{96}$/.test(value) ? value : null;
}

function sendBrowserSession(res, { user, token, tokens }) {
  res.cookie(cookieName, tokens.refreshToken, { ...cookieOptions, maxAge: service.SESSION_TTL_MS });
  res.json({ success: true, data: { user, token, browserSession: true } });
}

router.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

router.use(["/login", "/register", "/google", "/verify-otp", "/resend-otp"], rateLimit({
  windowMs: 10 * 60000, limit: 50,
  message: { success: false, message: "Too many sign-in attempts. Try again in ten minutes." },
}));
router.get("/config", (_req, res) => res.json({ success: true, data: authConfig() }));
function customerSignIn(signIn) {
  return async (req, res) => {
    const browserSession = req.body?.browserSession === true;
    const data = await signIn(req.body ?? {}, browserSession);
    if (browserSession) return sendBrowserSession(res, data);
    res.json({ success: true, data });
  };
}

router.post("/google", customerSignIn(service.googleLogin));
router.post("/verify-otp", customerSignIn(service.verifyOtp));
router.post("/resend-otp", async (req, res) => res.status(202).json({ success: true, data: await resendCode(req.body ?? {}) }));

router.post("/register", register);
router.post("/login", login);
router.post("/logout", async (req, res) => {
  const browserSession = req.body?.browserSession === true;
  if (browserSession) res.clearCookie(cookieName, cookieOptions);
  const data = await service.logoutUser(req.user?.id, browserSession ? sessionCookie(req) : null);
  res.json({ success: true, data, message: "Signed out successfully" });
});
router.get("/profile", authenticate, getMe);
router.put("/profile", authenticate, async (req, res) => {
  res.json({ success: true, data: await service.updateProfile(req.user.id, req.body ?? {}) });
});
router.post("/password/change", authenticate, async (req, res) => {
  await service.changePassword(req.user.id, req.body ?? {});
  res.clearCookie(cookieName, cookieOptions);
  res.json({ success: true, message: "Password changed. Sign in again." });
});
router.post("/refresh", async (req, res) => {
  if (req.body?.browserSession === true) {
    const cookie = sessionCookie(req);
    if (!cookie) return res.status(401).json({ success: false, message: "Session expired" });
    return sendBrowserSession(res, await service.refreshSession(cookie, true));
  }
  const { tokens } = await service.refreshSession(req.body?.refreshToken);
  res.json({ success: true, data: tokens });
});
router.get("/me", authenticate, getMe);
router.put("/saved/:itemId", authenticate, toggleSaved);
router.get("/users", authenticate, requireAdmin, getUsers);


export default router;
