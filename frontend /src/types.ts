export type CategoryType = 'all' | 'movies' | 'events' | 'concerts' | 'comedy' | 'theatre' | 'experiences';

export interface CastMember {
  id?: string;
  tmdbPersonId?: number;
  name: string;
  role: string;
  avatar: string;
  order?: number;
  knownForDepartment?: string;
}

export interface CrewMember {
  id: string;
  tmdbPersonId?: number;
  name: string;
  job: string;
  department: string;
  avatar?: string;
}

export interface MovieVideo {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
  publishedAt?: string;
  url: string;
}

export interface MovieImageAsset {
  url: string;
  thumbnailUrl: string;
  aspectRatio?: number;
  width?: number;
  height?: number;
  language?: string | null;
  kind: 'poster' | 'backdrop' | 'still';
}

export interface ExternalRatingSource {
  source: 'tmdb' | 'imdb';
  label: string;
  score: number;
  scale: 10;
  voteCount: number;
  retrievedAt?: string;
  attribution?: string;
}

export type SyncStatus = 'synced' | 'needs_review' | 'pending' | 'failed' | 'manual_only';

export interface MovieSyncMetadata {
  provider: 'tmdb' | 'manual';
  providerName: string;
  externalId?: string;
  imdbId?: string;
  status: SyncStatus;
  lastSyncedAt?: string;
  lastAttemptAt?: string;
  error?: string;
  imageSource?: string;
  attributionText?: string;
  manualOverrides?: string[];
  missingFields?: string[];
  matchConfidence?: number;
}

export interface PersonCreditItem {
  id?: string;
  tmdbMovieId?: number;
  title: string;
  originalTitle?: string;
  releaseYear?: number;
  role: string;
  department: 'Acting' | 'Directing' | 'Crew';
  poster?: string;
  mediaType?: 'movie' | 'tv';
  catalogMovieId?: string;
}

export interface PersonProfile {
  id: string;
  tmdbPersonId?: number;
  name: string;
  avatar?: string;
  biography?: string;
  birthday?: string;
  deathday?: string;
  placeOfBirth?: string;
  knownForDepartment?: string;
  alsoKnownAs?: string[];
  actingCredits: PersonCreditItem[];
  directingCredits: PersonCreditItem[];
  otherCrewCredits: PersonCreditItem[];
  source: 'tmdb' | 'catalog';
  lastFetchedAt?: string;
}

export interface Review {
  id: string;
  itemId?: string;
  itemType?: 'movie' | 'event';
  userId?: string;
  author: string;
  rating: number;
  date: string;
  updatedAt?: string;
  comment: string;
  userAvatar?: string;
  verified: boolean;
  helpfulCount?: number;
  helpfulBy?: string[];
}

export interface Showtime {
  id: string;
  time: string;
  format: '2D' | '3D' | 'IMAX 3D' | '4DX' | 'Dolby Atmos' | 'ScreenX' | 'Dolby Vision';
  language: string;
  price: number;
  status: 'available' | 'filling-fast' | 'almost-full' | 'sold-out';
  auditorium: string;
}

export interface Venue {
  id: string;
  name: string;
  address: string;
  distance: string;
  city: string;
  amenities: string[];
  formats: string[];
  showtimes: Showtime[];
}

export interface Movie {
  id: string;
  title: string;
  originalTitle?: string;
  subtitle?: string;
  tagline?: string;
  poster: string;
  backdrop: string;
  trailerUrl?: string;
  imdbUrl?: string;
  imdbId?: string;
  tmdbId?: number;
  rating: number; // Existing audience reference score (e.g., 8.5 / 10)
  voteCount: number;
  tmdbRating?: ExternalRatingSource; // Strictly separated TMDB rating
  imdbRating?: ExternalRatingSource; // Strictly separated IMDb rating (when permitted)
  genre: string[];
  duration: string; // e.g. "2h 46m"
  runtimeMinutes?: number;
  status?: string; // e.g. "Released", "Post Production"
  originalLanguage?: string; // ISO-639-1 or language label
  language: string[];
  productionCountries?: string[];
  productionCompanies?: string[];
  keywords?: string[];
  certification: 'PG-13' | 'PG' | 'R' | 'G' | 'UA 16+' | 'A' | 'U' | string;
  releaseDate: string;
  releaseYear?: number;
  synopsis: string;
  director: string;
  cast: CastMember[];
  crew?: CrewMember[];
  videos?: MovieVideo[];
  galleryImages?: MovieImageAsset[];
  relatedMovieIds?: string[];
  relatedTmdbIds?: number[];
  formats: string[];
  featured?: boolean;
  trending?: boolean;
  comingSoon?: boolean;
  ticketCountBooked?: number;
  metadataSync?: MovieSyncMetadata;
}

export interface Event {
  id: string;
  title: string;
  category: 'concerts' | 'comedy' | 'theatre' | 'experiences' | 'workshops';
  image: string;
  backdrop: string;
  artist: string;
  venueName: string;
  city: string;
  dateDay: string; // e.g., "18"
  dateMonth: string; // e.g., "OCT"
  fullDate: string; // e.g., "Friday, 18 Oct 2026"
  time: string; // e.g., "08:00 PM"
  startingPrice: number;
  language: string;
  ageRestriction: string;
  synopsis: string;
  featured?: boolean;
  trending?: boolean;
  organizer: string;
}

export interface Seat {
  id: string; // e.g. "G7"
  row: string; // "G"
  number: number; // 7
  tier: 'VIP Recliner' | 'Premium' | 'Executive' | 'Economy';
  price: number;
  status: 'available' | 'selected' | 'reserved' | 'unavailable';
}

export interface FoodAddon {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: 'Popcorn' | 'Snacks' | 'Beverages' | 'Combos';
  quantity: number;
}

export interface DigitalTicket {
  ticketId: string;
  bookingRef: string;
  type: 'movie' | 'event';
  title: string;
  poster: string;
  backdrop: string;
  venue: string;
  city: string;
  auditoriumOrHall: string;
  date: string;
  time: string;
  format?: string;
  seats: string[];
  totalPrice: number;
  qrCodeData: string;
  bookedAt: string;
  userEmail: string;
}

export interface City {
  name: string;
  country: string;
  state?: string;
  popular?: boolean;
  image?: string;
}

export interface FilterOptions {
  category: CategoryType;
  languages: string[];
  genres: string[];
  formats: string[];
  searchQuery: string;
  sortBy: 'popularity' | 'rating' | 'releaseDate';
  priceRange: [number, number];
}

export type ViewState = 
  | { type: 'home' }
  | { type: 'movie-detail'; movieId: string }
  | { type: 'person-detail'; personId: string; personName?: string; tmdbPersonId?: number; fromMovieId?: string }
  | { type: 'event-detail'; eventId: string }
  | { type: 'booking-flow'; itemId: string; itemType: 'movie' | 'event'; step: 1 | 2 | 3 | 4 }
  | { type: 'ticket-success'; ticket: DigitalTicket }
  | { type: 'profile'; activeTab?: 'tickets' | 'saved' | 'offers' | 'settings' }
  | { type: 'auth'; initialMode?: 'user' | 'admin' | 'register' }
  | { type: 'admin'; initialTab?: 'venues' | 'seats' | 'events' | 'shows' | 'bookings' | 'schema' | 'metadata' };
