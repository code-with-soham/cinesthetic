import mongoose from "mongoose";
import * as seatRepository from "./seat.repository.js";
import * as showInventoryRepository from "./showInventory.repository.js";

function toRowLabel(index) {
  if (index < 26) {
    return String.fromCharCode(65 + index);
  }
  const first = Math.floor(index / 26) - 1;
  const second = index % 26;
  return `${String.fromCharCode(65 + first)}${String.fromCharCode(65 + second)}`;
}

function isStandaloneTransactionError(error) {
  const msg = error?.message || "";
  return (
    error?.code === 20 ||
    error?.code === 263 ||
    msg.includes("Transaction numbers are only allowed on a replica set") ||
    msg.includes("Sessions are not supported") ||
    msg.includes("does not support retryable writes")
  );
}

export async function generateSeatsForHall(
  hallId,
  totalRows,
  seatsPerRow,
  premiumRows = []
) {
  const seats = [];

  for (let row = 0; row < totalRows; row++) {
    const rowLabel = toRowLabel(row);

    const seatType = premiumRows.includes(rowLabel) ? "PREMIUM" : "REGULAR";

    for (let seatNumber = 1; seatNumber <= seatsPerRow; seatNumber++) {
      seats.push({
        hallId,
        rowLabel,
        seatNumber,
        seatType,
      });
    }
  }

  return seatRepository.createMany(seats);
}

export async function getSeatsByHallId(hallId) {
  return seatRepository.findByHallId(hallId);
}

export async function generateShowInventory(showId, hallId) {
  const seats = await seatRepository.findByHallId(hallId);

  if (seats.length === 0) {
    throw new Error("No seats found for this hall");
  }

  const inventory = seats.map((seat) => ({
    showId,
    seatId: seat._id,
    status: "AVAILABLE",
    holdUntil: null,
    version: 0,
  }));

  return showInventoryRepository.createMany(inventory);
}

export async function getShowSeats(showId) {
  await showInventoryRepository.releaseExpiredHolds(showId);

  const inventory = await showInventoryRepository.findByShowId(showId);

  return inventory
    .filter((item) => Boolean(item.seatId))
    .sort((a, b) => {
      const rowCompare = a.seatId.rowLabel.localeCompare(b.seatId.rowLabel);

      if (rowCompare !== 0) {
        return rowCompare;
      }

      return a.seatId.seatNumber - b.seatId.seatNumber;
    });
}

export async function holdSeats(showId, seatIds) {
  if (!seatIds || seatIds.length === 0) {
    throw new Error("At least one seat is required");
  }

  const uniqueSeatIds = [...new Set(seatIds)];

  if (uniqueSeatIds.length !== seatIds.length) {
    throw new Error("Duplicate seat IDs are not allowed");
  }

  if (typeof showInventoryRepository.releaseExpiredHolds === "function") {
    await showInventoryRepository.releaseExpiredHolds(showId);
  }

  const holdUntil = new Date(Date.now() + 5 * 60 * 1000);

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const result = await showInventoryRepository.holdSeats(
      showId,
      uniqueSeatIds,
      holdUntil,
      session
    );

    if (result.modifiedCount !== uniqueSeatIds.length) {
      const err = new Error("One or more seats are not available");
      err.statusCode = 409;
      throw err;
    }

    await session.commitTransaction();

    return {
      success: true,
      seatIds: uniqueSeatIds,
      holdUntil,
    };
  } catch (error) {
    await session.abortTransaction().catch(() => {});

    if (isStandaloneTransactionError(error)) {
      const fallbackResult = await showInventoryRepository.holdSeats(
        showId,
        uniqueSeatIds,
        holdUntil
      );
      if (fallbackResult.modifiedCount !== uniqueSeatIds.length) {
        const err = new Error("One or more seats are not available");
        err.statusCode = 409;
        throw err;
      }
      return {
        success: true,
        seatIds: uniqueSeatIds,
        holdUntil,
      };
    }

    throw error;
  } finally {
    await session.endSession();
  }
}

export async function releaseSeats(showId, seatIds) {
  if (!seatIds || seatIds.length === 0) {
    throw new Error("At least one seat is required");
  }

  const uniqueSeatIds = [...new Set(seatIds)];

  if (uniqueSeatIds.length !== seatIds.length) {
    throw new Error("Duplicate seat IDs are not allowed");
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const result = await showInventoryRepository.releaseSeats(
      showId,
      uniqueSeatIds,
      session
    );

    if (result.modifiedCount !== uniqueSeatIds.length) {
      const err = new Error("One or more seats are not held");
      err.statusCode = 409;
      throw err;
    }

    await session.commitTransaction();

    return {
      success: true,
      seatIds: uniqueSeatIds,
    };
  } catch (error) {
    await session.abortTransaction().catch(() => {});

    if (isStandaloneTransactionError(error)) {
      const fallbackResult = await showInventoryRepository.releaseSeats(
        showId,
        uniqueSeatIds
      );
      if (fallbackResult.modifiedCount !== uniqueSeatIds.length) {
        const err = new Error("One or more seats are not held");
        err.statusCode = 409;
        throw err;
      }
      return {
        success: true,
        seatIds: uniqueSeatIds,
      };
    }

    throw error;
  } finally {
    await session.endSession();
  }
}

export async function releaseExpiredHolds(showId) {
  return showInventoryRepository.releaseExpiredHolds(showId);
}
