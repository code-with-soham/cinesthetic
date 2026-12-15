import express from "express";
import mongoose from "mongoose";

import {
  getShowSeats,
  getHallSeats,
  generateHallSeats,
  generateShowInventoryHandler,
  holdSeats,
  releaseSeats,
} from "./inventory.controller.js";

import {
  validateShowId,
  validateHoldRequest,
  validateReleaseRequest,
} from "./inventory.validation.js";
import { authenticate, requireAdmin } from "../../middleware/auth.middleware.js";

const router = express.Router();

function validateHallIdParam(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.hallId)) {
    return res.status(400).json({ success: false, message: "Invalid hall ID" });
  }
  next();
}

router.get("/shows/:showId/seats", validateShowId, getShowSeats);

router.get("/halls/:hallId/seats", validateHallIdParam, getHallSeats);

router.post(
  "/halls/:hallId/seats/generate",
  requireAdmin,
  validateHallIdParam,
  generateHallSeats
);

router.post(
  "/shows/:showId/inventory/generate",
  requireAdmin,
  validateShowId,
  generateShowInventoryHandler
);

router.post("/inventory/hold", authenticate, validateHoldRequest, holdSeats);

router.post("/inventory/release", authenticate, validateReleaseRequest, releaseSeats);

export default router;
