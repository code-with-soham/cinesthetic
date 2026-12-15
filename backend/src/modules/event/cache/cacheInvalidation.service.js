import { cacheService } from "../cache/service.js";
import { CacheKeys } from "../cache/utils/cacheKey.js";

export class CacheInvalidationService {
  async invalidateEventCache(eventId) {
    const keys = [
      CacheKeys.event(eventId),
      CacheKeys.eventDetail(eventId),
      CacheKeys.eventsList('*'),
      CacheKeys.eventsSearch('*'),
    ];

    await Promise.all(keys.map((key) => key.includes("*")
      ? cacheService.deletePattern(key) : cacheService.delete(key)));
  }
}


export const cacheInvalidationService = new CacheInvalidationService();