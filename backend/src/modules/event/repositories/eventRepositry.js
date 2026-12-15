import { Event } from "../models/eventModel.js";

import Show from "../models/show.js";
export class eventRepository {
  async createEvent(eventData) {
    const event = new Event(eventData);
    return await event.save();
  }

  async findEventById(id) {
    return await Event.findById(id).lean();
  }

  async findAllEvents(filter = {}) {
    const query = {};
    if (filter.city) {
      query.city = new RegExp(filter.city, "i");
    }
    if (filter.category) {
      query.category = filter.category;
    }
    if (filter.status) {
      query.status = filter.status;
    }
    if (filter.id) {
      query._id = filter.id;
    }
    if (filter.organizer) {
      query.organizer = new RegExp(filter.organizer, "i");
    }
    if (filter.hostname) {
      query.hostname = new RegExp(filter.hostname, "i");
    }
    if (filter.search) {
      const escaped = String(filter.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      query.$or = [
        { title: regex },
        { category: regex },
        { city: regex },
        { organizer: regex },
        { hostname: regex },
        { genres: regex },
        { director: regex },
      ];
    }

    const parsedLimit = Number(filter.limit);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
    const parsedPage = Number(filter.page);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const skip = (page - 1) * limit;

    const sortField = filter.sortBy || "createdAt";
    const sortDir = filter.sortOrder === "asc" ? 1 : -1;

    const [events, total] = await Promise.all([
      Event.find(query)
        .sort({ [sortField]: sortDir })
        .skip(skip)
        .limit(limit)
        .lean(),
      Event.countDocuments(query),
    ]);

    return {
      events,
      total,
    };
  }

  async updateEvent(id, eventData) {
    return await Event.findByIdAndUpdate(
      id,
      { $set: eventData },
      { returnDocument: "after", runValidators: true }
    ).lean();
  }

  async deleteEvent(id) {
    if (await Show.exists({ eventId: id, status: "SCHEDULED", endTime: { $gt: new Date() } })) {
      throw Object.assign(new Error("Cancel scheduled shows before deleting this event."), { statusCode: 409 });
    }
    return await Event.findByIdAndDelete(id).lean();
  }
}
