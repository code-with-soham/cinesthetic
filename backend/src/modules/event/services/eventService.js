import { cacheService } from "../cache/service.js";
import { CacheKeys } from "../cache/utils/cacheKey.js";
import { cacheInvalidationService } from "../cache/cacheInvalidation.service.js";
import { EventResponseDto } from "../dtos/dto.js";

export class eventService {
  constructor(EventRepository) {
    this.EventRepository = EventRepository;
  }

  async createEvent(eventData) {
    const event = await this.EventRepository.createEvent(eventData);
    await Promise.all([
      cacheService.deletePattern(CacheKeys.eventPattern(event._id)),
      cacheService.deletePattern(CacheKeys.eventsList("*")),
    ]);
    return event;
  }

  async getAllEvents(filter = {}) {
    const filterKey = JSON.stringify(filter);
    const cacheKey = CacheKeys.eventsList(filterKey);
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }

    const { events, total, totalCount } = await this.EventRepository.findAllEvents(filter);
    const resolvedTotal = totalCount ?? total ?? events.length;
    const result = {
      events: events.map((e) => new EventResponseDto(e)),
      totalCount: resolvedTotal,
      page: filter.page || 1,
      limit: filter.limit || 20,
    };
    await cacheService.set(cacheKey, result, { ttl: 3600 });
    return result;
  }

  async getEventById(id) {
    const cacheKey = CacheKeys.event(id);
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }
    const event = await this.EventRepository.findEventById(id);
    if (!event) {
      throw new Error("Event not found");
    }
    await cacheService.set(cacheKey, event, { ttl: 3600 });
    return event;
  }

  async updateEvent(id, eventData) {
    const updatedEvent = await this.EventRepository.updateEvent(id, eventData);
    if (!updatedEvent) {
      throw new Error("Event not found");
    }
    await cacheInvalidationService.invalidateEventCache(id);
    return updatedEvent;
  }

  async deleteEvent(id) {
    const deletedEvent = await this.EventRepository.deleteEvent(id);
    if (!deletedEvent) {
      throw new Error("Event not found");
    }
    await Promise.all([
      cacheService.delete(CacheKeys.event(id)),
      cacheService.deletePattern(CacheKeys.eventsList("*")),
    ]);
    return deletedEvent;
  }
}
