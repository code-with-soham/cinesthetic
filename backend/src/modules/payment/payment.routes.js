import { Router } from "express";
import {
  processPaymentHandler,
  getAllPayments,
  getMyPayments,
} from "./payment.controller.js";
import { authenticate, requireAdmin } from "../../middleware/auth.middleware.js";

const router = Router();

router.post("/process", authenticate, processPaymentHandler);
router.get("/my", authenticate, getMyPayments);
router.get("/", authenticate, requireAdmin, getAllPayments);

export default router;
