import mongoose, { Schema } from "mongoose";

const VenueSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    description: { type: String, required: true },
    menu: {
      type: [{
        _id: false,
        id: { type: String, required: true, maxlength: 64 },
        name: { type: String, trim: true, required: true, maxlength: 80 },
        price: { type: Number, required: true, min: 1, max: 10000, validate: Number.isInteger },
      }],
      default: [],
      validate: items => Array.isArray(items) && items.length <= 30 && new Set(items.map(item => item.id)).size === items.length,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'maintenance'],
      default: 'active'
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

export const Venue = mongoose.model('Venue', VenueSchema);