import * as inventoryService from "./inventory.service.js";
import Hall from "../hall/hall.model.js";
import Show from "../event/models/show.js";

export async function getShowSeats(req, res, next) {
  try {
    const { showId } = req.params;

    const seats = await inventoryService.getShowSeats(showId);

    res.status(200).json({
      success: true,
      data: seats,
    });
  } catch (error) {
    next(error);
  }
}

export async function getHallSeats(req, res, next) {
  try {
    const { hallId } = req.params;
    const seats = await inventoryService.getSeatsByHallId(hallId);
    res.status(200).json({
      success: true,
      data: seats,
    });
  } catch (error) {
    next(error);
  }
}

export async function generateHallSeats(req, res, next) {
  try {
    const { hallId } = req.params;
    const hall = await Hall.findById(hallId).lean();
    if (!hall) {
      return res.status(404).json({ success: false, message: "Hall not found" });
    }
    const existing = await inventoryService.getSeatsByHallId(hallId);
    if (existing.length > 0) {
      return res.status(200).json({
        success: true,
        data: existing,
        message: "Seats already exist for this hall",
      });
    }
    const premiumRows = Array.isArray(req.body?.premiumRows) ? req.body.premiumRows : [];
    const created = await inventoryService.generateSeatsForHall(
      hallId,
      hall.totalRows,
      hall.seatsPerRow,
      premiumRows
    );
    res.status(201).json({
      success: true,
      data: created,
      message: "Seats generated successfully",
    });
  } catch (error) {
    next(error);
  }
}

export async function generateShowInventoryHandler(req, res, next) {
  try {
    const { showId } = req.params;
    const show = await Show.findById(showId).lean();
    if (!show) {
      return res.status(404).json({ success: false, message: "Show not found" });
    }
    const existing = await inventoryService.getShowSeats(showId);
    if (existing.length > 0) {
      return res.status(200).json({
        success: true,
        data: existing,
        message: "Show inventory already exists",
      });
    }
    const created = await inventoryService.generateShowInventory(showId, show.hallId);
    res.status(201).json({
      success: true,
      data: created,
      message: "Show inventory generated successfully",
    });
  } catch (error) {
    next(error);
  }
}

export async function holdSeats(req, res, next) {
  try {
    const { showId, seatIds } = req.body;

    if (!await Show.exists({ _id: showId, status: "SCHEDULED", startTime: { $gt: new Date() } })) {
      return res.status(409).json({ success: false, message: "This show is no longer available" });
    }
    const result = await inventoryService.holdSeats(showId, seatIds, req.user.id);

    res.status(200).json({
      success: true,
      message: "Seats held successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function releaseSeats(req, res, next) {
  try {
    const { showId, seatIds } = req.body;

    const result = await inventoryService.releaseSeats(showId, seatIds, req.user.id);

    res.status(200).json({
      success: true,
      message: "Seats released successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
