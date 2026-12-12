import { Router } from "express";
import {
  register,
  login,
  logout,
  getMe,
  toggleSaved,
  getUsers,
  changeRole,
} from "./auth.controller.js";
import { authenticate, requireAdmin } from "../../middleware/auth.middleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", authenticate, getMe);
router.put("/saved/:itemId", authenticate, toggleSaved);
router.get("/users", authenticate, requireAdmin, getUsers);
router.patch("/users/:id/role", authenticate, requireAdmin, changeRole);

export default router;
