import { Router } from "express";
import {
  processPaymentHandler,
  getAllPayments,
  getMyPayments,
} from "./payment.controller.js";
import { authenticate, requireAdmin } from "../../middleware/auth.middleware.js";

import { createOrder, syncOrder } from "./payment.service.js";
import { testKey } from "./razorpay.js";

const router = Router();

router.get("/config", authenticate, (_req, res) => {
  testKey();
  res.json({ success: true, data: { mode: "test" } });
});
router.post("/order", authenticate, async (req, res) => {
  res.json({ success: true, data: await createOrder(req.user, req.body?.bookingId) });
});
router.post("/sync", authenticate, async (req, res) => {
  res.json({ success: true, data: await syncOrder(req.user, req.body?.bookingId) });
});
router.post("/process", authenticate, processPaymentHandler);
router.get("/my", authenticate, getMyPayments);
router.get("/", authenticate, requireAdmin, getAllPayments);

export default router;
