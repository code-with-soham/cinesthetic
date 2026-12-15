import mongoose from "mongoose";
import Hall from "../../hall/hall.model.js";
import Show from "../models/show.js";
import ShowInventory from "../../inventory/showInventory.model.js";

export class ShowRepository {
  async create(showData) {
    if (new Date(showData.startTime) <= new Date()) {
      throw Object.assign(new Error("Select a future showtime."), { statusCode: 400 });
    }
    return mongoose.connection.transaction(async session => {
      // Concurrent schedulers must serialize the final overlap check for this hall.
      const { hallId, startTime, endTime } = showData;
      const hall = await Hall.findByIdAndUpdate(hallId, { $inc: { scheduleVersion: 1 } }, { session });
      if (!hall) throw Object.assign(new Error("Hall not found"), { statusCode: 404 });
      const conflict = await Show.exists({
        hallId, status: "SCHEDULED", startTime: { $lt: endTime }, endTime: { $gt: startTime },
      }).session(session);
      if (conflict) throw Object.assign(new Error("Show overlaps with an existing show"), { statusCode: 409 });
      return new Show(showData).save({ session });
    });
  }

  async findAll(filter = {}) {
    const query = {};
    if (filter.eventId) query.eventId = filter.eventId;
    if (filter.hallId) query.hallId = filter.hallId;
    if (filter.status) query.status = filter.status;
    return Show.find(query).sort({ startTime: 1 }).lean();
  }

  async findById(id) {
    return Show.findById(id).lean();
  }

  async findByEventId(eventId) {
    return Show.find({ eventId }).sort({ startTime: 1 }).lean();
  }

  async findByHallId(hallId) {
    return Show.find({ hallId }).lean();
  }

  async updateById(id, updateData) {
    if (updateData.status === "CANCELLED" || updateData.eventId) {
      const occupied = await ShowInventory.exists({ showId: id, $or: [
        { status: "BOOKED" }, { status: "HELD", holdUntil: { $gt: new Date() } },
      ] });
      if (occupied) throw Object.assign(new Error("Resolve active bookings or holds before changing this show."), { statusCode: 409 });
    }
    return Show.findByIdAndUpdate(
      id,
      { $set: updateData },
      { returnDocument: "after", runValidators: true }
    ).lean();
  }

  async findOverlappingShow(hallId, startTime, endTime, excludeShowId) {
    const query = {
      hallId,
      status: { $ne: "CANCELLED" },
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    };

    if (excludeShowId) {
      query._id = { $ne: excludeShowId };
    }

    return Show.findOne(query).lean();
  }

  async hasInventory(showId) {
    return Boolean(await ShowInventory.exists({ showId }));
  }
}
