import { cacheService } from "../cache/service.js";
import { CacheKeys } from "../cache/utils/cacheKey.js";

export class venueService {
  constructor(VenueRepository) {
    this.VenueRepository = VenueRepository;
  }

  async createVenue(venueData) {
    if (!venueData.name || !venueData.city) {
      const err = new Error("Venue name and city are required");
      err.statusCode = 400;
      throw err;
    }
    const venue = await this.VenueRepository.createVenue(venueData);
    await cacheService.deletePattern(CacheKeys.venuePattern());
    const venues = await this.VenueRepository.findAllVenues();
    await cacheService.set(CacheKeys.venuesByCity("all"), venues, { ttl: 3600 });
    return venue;
  }

  async getAllVenues() {
    const cacheKey = CacheKeys.venuesByCity("all");
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }
    const venues = await this.VenueRepository.findAllVenues();
    await cacheService.set(cacheKey, venues, { ttl: 3600 });
    return venues;
  }

  async updateVenue(venueId, updateData) {
    const venue = await this.VenueRepository.updateVenue(venueId, updateData);
    if (!venue) {
      throw new Error(`Venue with id ${venueId} not found.`);
    }
    await cacheService.deletePattern(CacheKeys.venuePattern());
    return venue;
  }

  async deleteVenue(venueId) {
    const venue = await this.VenueRepository.deleteVenue(venueId);
    if (!venue) {
      throw new Error(`Venue with id ${venueId} not found.`);
    }
    await cacheService.deletePattern(CacheKeys.venuePattern());
    return venue;
  }
}
