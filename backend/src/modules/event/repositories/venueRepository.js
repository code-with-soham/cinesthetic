import { Venue } from "../models/venue.js";
import Hall from "../../hall/hall.model.js";
export class venueRepository {
  // venue crud
  async createVenue(venueData) {
    const venue = new Venue(venueData);
    return await venue.save();
  }
  async findVenueById(id) {
    return await Venue.findById(id).lean();
  }
  async findAllVenues() {
    return await Venue.find({ status: 'active' }).lean();
  }
  async updateVenue(id, updateData) {
    return await Venue.findByIdAndUpdate(
      id,
      { $set: updateData },
      { returnDocument: "after", runValidators: true }
    ).lean();
  }
  async deleteVenue(id) {
    if (await Hall.exists({ venueId: id })) {
      throw Object.assign(new Error("A venue with halls cannot be deleted."), { statusCode: 409 });
    }
    return await Venue.findByIdAndDelete(id).lean();
  }
}