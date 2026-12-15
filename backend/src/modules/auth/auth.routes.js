import { Router } from "express";
import {
  register,
  login,
  logout,
  getMe,
  toggleSaved,
  getUsers,

} from "./auth.controller.js";
import { authenticate, requireAdmin } from "../../middleware/auth.middleware.js";

import * as service from "./auth.service.js";

import { authConfig, resendCode } from "./verification.js";
import { rateLimit } from "express-rate-limit";

const router = Router();
router.use(["/login", "/register", "/google", "/verify-otp", "/resend-otp"], rateLimit({
  windowMs: 10 * 60000, limit: 50,
  message: { success: false, message: "Too many sign-in attempts. Try again in ten minutes." },
}));
router.get("/config", (_req, res) => res.json({ success: true, data: authConfig() }));
router.post("/google", async (req, res) => res.status(202).json({ success: true, data: await service.googleLogin(req.body ?? {}) }));
router.post("/verify-otp", async (req, res) => res.json({ success: true, data: await service.verifyOtp(req.body ?? {}) }));
router.post("/resend-otp", async (req, res) => res.status(202).json({ success: true, data: await resendCode(req.body ?? {}) }));

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/profile", authenticate, getMe);
router.put("/profile", authenticate, async (req, res) => {
  res.json({ success: true, data: await service.updateProfile(req.user.id, req.body ?? {}) });
});
router.post("/password/change", authenticate, async (req, res) => {
  await service.changePassword(req.user.id, req.body ?? {});
  res.json({ success: true, message: "Password changed. Sign in again." });
});
router.post("/refresh", async (req, res) => {
  res.json({ success: true, data: await service.refreshSession(req.body?.refreshToken) });
});
router.get("/me", authenticate, getMe);
router.put("/saved/:itemId", authenticate, toggleSaved);
router.get("/users", authenticate, requireAdmin, getUsers);


export default router;
