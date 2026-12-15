import mongoose from "mongoose";

const EventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, index: true },
    category: { type: String, required: true, trim: true, index: true },
    dateLocation: { type: String, required: true },
    city: { type: String, required: true, trim: true, index: true },
    duration: { type: Number, min: 1, required() { return !this.sourceUrl; } },
    sourceUrl: String,
    featureOrder: Number,
    language: { type: String, required: true, trim: true },
    organizer: { type: String, required: true, trim: true, index: true },
    hostname: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true, trim: true },
    image: { type: [String], required: true, trim: true },
    status: {
      type: String,
      enum: ["active", "inactive", "maintenance", "completed"],
      default: "active",
    },
    posterUrl: { type: String, required: true, trim: true },
    ageRestriction: {
      type: String,
      required: true,
      enum: ["All ages", "18+", "21+"],
      default: "All ages",
    },
    // Extended CINESTHETIC catalog & TMDB metadata fields (all optional for full backward compatibility)
    languages: { type: [String], default: undefined },
    backdropUrl: { type: String, trim: true },
    originalTitle: { type: String, trim: true },
    tagline: { type: String, trim: true },
    genres: { type: [String], default: undefined },
    formats: { type: [String], default: undefined },
    releaseDate: { type: String, trim: true },
    releaseYear: { type: Number },
    runtimeMinutes: { type: Number },
    originalLanguage: { type: String, trim: true },
    certification: { type: String, trim: true },
    director: { type: String, trim: true },
    productionCountries: { type: [String], default: undefined },
    productionCompanies: { type: [String], default: undefined },
    keywords: { type: [String], default: undefined },
    cast: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    crew: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    videos: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    galleryImages: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    trailerUrl: { type: String, trim: true },
    tmdbId: { type: Number, index: true },
    imdbId: { type: String, trim: true, index: true },
    imdbUrl: { type: String, trim: true },
    tmdbRating: { type: mongoose.Schema.Types.Mixed, default: undefined },
    imdbRating: { type: mongoose.Schema.Types.Mixed, default: undefined },
    externalRating: { type: Number },
    externalVoteCount: { type: Number },
    metadataSync: { type: mongoose.Schema.Types.Mixed, default: undefined },
    relatedTmdbIds: { type: [Number], default: undefined },
    featured: { type: Boolean, default: false },
    comingSoon: { type: Boolean, default: false },
    basePrice: { type: Number },
    venueNames: { type: [String], default: undefined },
    ticketCountBooked: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    versionKey: false,
  }
);

EventSchema.index(
  {
    title: "text",
    category: "text",
    city: "text",
    organizer: "text",
    hostname: "text",
  },
  {
    default_language: "none",
    language_override: "searchLanguage",
  }
);

EventSchema.index({
  title: 1,
  category: 1,
  language: 1,
  organizer: 1,
  hostname: 1,
  city: 1,
  createdAt: -1,
});

export const Event = mongoose.model("Event", EventSchema);
