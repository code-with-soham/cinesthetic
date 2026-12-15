import Hall from "./hall.model.js";

export class HallRepository {
  async create(hallData) {
    return new Hall(hallData).save();
  }

  async findAll(filter = {}) {
    const query = {};
    if (filter.venueId) {
      query.venueId = filter.venueId;
    }
    return Hall.find(query).sort({ name: 1 }).lean();
  }

  async findById(id) {
    return Hall.findById(id).lean();
  }

  async updateById(id, updateData) {
    return Hall.findByIdAndUpdate(
      id,
      { $set: updateData },
      { returnDocument: "after", runValidators: true }
    ).lean();
  }
}
