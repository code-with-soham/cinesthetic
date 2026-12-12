import { Router } from "express";
import {
  createBooking,
  getMyBookings,
  getAllBookings,
  getBookingById,
  cancelBooking,
} from "./booking.controller.js";
import { authenticate, requireAdmin } from "../../middleware/auth.middleware.js";

const router = Router();

router.post("/", authenticate, createBooking);
router.get("/my", authenticate, getMyBookings);
router.get("/", authenticate, requireAdmin, getAllBookings);
router.get("/:id", authenticate, getBookingById);
router.patch("/:id/cancel", authenticate, cancelBooking);

export default router;
