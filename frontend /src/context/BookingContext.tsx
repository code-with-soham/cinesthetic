import React, { createContext, useContext, useState } from 'react';
import { Movie, Event, Venue, Showtime, Seat, FoodAddon, DigitalTicket, ViewState, CategoryType, Review } from '../types';
import { MOCK_MOVIES, MOCK_EVENTS, MOCK_VENUES, MOCK_FOOD_ADDONS } from '../data/mockData';
import { schemaDb } from '../data/schemaStore';
import { validateRatingSubmission } from '../utils/ratings';
import {
  MovieEnrichmentPayload,
  mergeMovieMetadata,
  findDuplicateCatalogMovie,
  detectMissingMetadata,
  extractImdbId,
  extractReleaseYear,
  formatRuntimeMinutes,
  slugifyMovieId,
  deduplicateCast,
  deduplicateCrew,
} from '../utils/metadata';

const REVIEWS_STORAGE_KEY = 'cinesthetic_reviews_v1';
const MOVIES_STORAGE_KEY = 'cinesthetic_movies_v2';
const TICKETS_STORAGE_KEY = 'cinesthetic_tickets_v1';
const SAVED_ITEMS_STORAGE_KEY = 'cinesthetic_saved_v1';

const DEFAULT_TICKETS: DigitalTicket[] = [
  {
    ticketId: 'TKT-89421',
    bookingRef: 'CNST-99812-MH',
    type: 'movie',
    title: 'DUNE: PART TWO',
    poster: MOCK_MOVIES[0].poster,
    backdrop: MOCK_MOVIES[0].backdrop,
    venue: 'INOX Luxe & Laser IMAX',
    city: 'Maharashtra',
    auditoriumOrHall: 'Screen 1 (Laser IMAX)',
    date: 'Thursday, 06 Aug 2026',
    time: '08:45 PM',
    format: 'IMAX 3D',
    seats: ['F12', 'F13'],
    totalPrice: 850,
    qrCodeData: 'CNST-99812-MH-F12-F13',
    bookedAt: '2026-08-01',
    userEmail: 'koushik.hashcode@gmail.com'
  }
];

function loadInitialTickets(): DigitalTicket[] {
  if (typeof window === 'undefined') return DEFAULT_TICKETS;
  try {
    const raw = window.localStorage.getItem(TICKETS_STORAGE_KEY);
    if (!raw) return DEFAULT_TICKETS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as DigitalTicket[];
    }
  } catch {
    // Fallback to initial seeded ticket
  }
  return DEFAULT_TICKETS;
}

function loadInitialSavedItems(): string[] {
  if (typeof window === 'undefined') return ['dune-part-two', 'coldplay-music-of-spheres'];
  try {
    const raw = window.localStorage.getItem(SAVED_ITEMS_STORAGE_KEY);
    if (!raw) return ['dune-part-two', 'coldplay-music-of-spheres'];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string');
    }
  } catch {
    // Fallback to initial saved items
  }
  return ['dune-part-two', 'coldplay-music-of-spheres'];
}

function hydrateInitialMovies(): Movie[] {
  const seedNormalized: Movie[] = MOCK_MOVIES.map((m) => ({
    ...m,
    imdbId: m.imdbId || extractImdbId(m.imdbUrl),
    releaseYear: m.releaseYear || extractReleaseYear(m.releaseDate),
    cast: deduplicateCast(m.cast),
  }));

  if (typeof window === 'undefined') return seedNormalized;
  try {
    const raw = window.localStorage.getItem(MOVIES_STORAGE_KEY);
    if (!raw) return seedNormalized;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return seedNormalized;

    const persistedMap = new Map<string, Movie>();
    for (const item of parsed) {
      if (item && typeof item.id === 'string') {
        persistedMap.set(item.id, item as Movie);
      }
    }

    // Preserve all seed movie IDs in order, applying any persisted enrichment/edits,
    // plus append newly imported TMDB movies without duplicates.
    const merged: Movie[] = seedNormalized.map((seed) => {
      const saved = persistedMap.get(seed.id);
      return saved ? { ...seed, ...saved, id: seed.id } : seed;
    });

    const seedIds = new Set(seedNormalized.map((m) => m.id));
    for (const item of parsed) {
      if (item && typeof item.id === 'string' && !seedIds.has(item.id)) {
        merged.push(item as Movie);
      }
    }

    return merged;
  } catch {
    return seedNormalized;
  }
}

const INITIAL_REVIEWS_BY_ITEM: Record<string, Review[]> = {
  'dune-part-two': [
    {
      id: 'r-dune-1',
      itemId: 'dune-part-two',
      itemType: 'movie',
      author: 'Marcus Vance (Film Critic)',
      rating: 5,
      date: 'Aug 2026',
      comment:
        'A monumental cinematic achievement. Denis Villeneuve crafts visual scale and sound design that demands to be seen on the largest IMAX screen available.',
      verified: true,
      helpfulCount: 4,
      helpfulBy: [],
    },
    {
      id: 'r-dune-2',
      itemId: 'dune-part-two',
      itemType: 'movie',
      author: 'Elena Rostova',
      rating: 4.8,
      date: 'Jul 2026',
      comment:
        'The score by Hans Zimmer combined with Timothée and Zendaya’s incredible performances makes this an unforgettable masterpiece.',
      verified: true,
      helpfulCount: 2,
      helpfulBy: [],
    },
  ],
};

function loadInitialReviews(): Record<string, Review[]> {
  if (typeof window === 'undefined') return INITIAL_REVIEWS_BY_ITEM;
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return INITIAL_REVIEWS_BY_ITEM;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, Review[]>;
    }
  } catch {
    // Fallback to initial seeded reviews if localStorage is unavailable or corrupted
  }
  return INITIAL_REVIEWS_BY_ITEM;
}

export interface ReviewSubmissionPayload {
  itemId: string;
  itemType: 'movie' | 'event';
  rating: number;
  comment: string;
  userId: string;
  author: string;
  verified: boolean;
}

interface BookingContextType {
  // Navigation & View
  viewState: ViewState;
  setViewState: (view: ViewState) => void;
  selectedCategory: CategoryType;
  setSelectedCategory: (cat: CategoryType) => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;

  // Search & Modals
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isLocationOpen: boolean;
  setIsLocationOpen: (open: boolean) => void;
  trailerModalUrl: string | null;
  setTrailerModalUrl: (url: string | null) => void;

  // Data Collections
  movies: Movie[];
  events: Event[];
  venues: Venue[];

  // Active Booking Draft
  bookingItem: { type: 'movie' | 'event'; data: Movie | Event } | null;
  selectedDate: string; // e.g., "2026-10-18" or "THU 06"
  selectedVenue: Venue | null;
  selectedShowtime: Showtime | null;
  selectedSeats: Seat[];
  foodAddons: FoodAddon[];
  promoCode: string;
  discountPercentage: number;
  
  // Booking Action Handlers
  startBooking: (item: Movie | Event, type: 'movie' | 'event') => void;
  setSelectedDate: (date: string) => void;
  setSelectedVenue: (venue: Venue | null) => void;
  setSelectedShowtime: (st: Showtime | null) => void;
  toggleSeatSelection: (seat: Seat) => void;
  updateFoodQuantity: (foodId: string, change: number) => void;
  applyPromoCode: (code: string) => boolean;
  clearBookingDraft: () => void;
  completePayment: (paymentMethod?: 'upi' | 'card' | 'netbanking' | 'wallet') => DigitalTicket;

  // User Saved Data & History
  savedItemIds: string[];
  toggleFavorite: (id: string) => void;
  myTickets: DigitalTicket[];

  // Community Ratings & Reviews
  reviewsByItem: Record<string, Review[]>;
  getItemReviews: (itemId: string) => Review[];
  submitReview: (payload: ReviewSubmissionPayload) => Promise<{ success: boolean; error?: string }>;
  toggleReviewHelpful: (itemId: string, reviewId: string, userId: string) => void;

  // Movie Metadata Enrichment & Admin Sync
  applyTmdbEnrichment: (movieId: string, payload: MovieEnrichmentPayload, matchConfidence?: number) => void;
  importNewTmdbMovie: (payload: MovieEnrichmentPayload) => { created: boolean; movie?: Movie; reason?: string };
  addCatalogMovie: (draft: {
    title: string;
    synopsis?: string;
    durationMinutes?: number;
    languages?: string[];
    poster?: string;
    backdrop?: string;
    certification?: string;
    releaseDate?: string;
  }) => { created: boolean; movie: Movie };
  updateMovieMetadata: (movieId: string, patch: Partial<Movie>, options?: { markManualOverrideFields?: string[] }) => void;
  recordSyncFailure: (movieId: string, errorMessage: string) => void;
  markMovieNeedsReview: (movieId: string, note: string) => void;
  resetMovieManualOverride: (movieId: string, field: string) => void;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export const BookingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [viewState, setViewState] = useState<ViewState>({ type: 'home' });
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('all');
  const [selectedCity, setSelectedCity] = useState<string>('Maharashtra');

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [trailerModalUrl, setTrailerModalUrl] = useState<string | null>(null);

  // Draft booking states
  const [bookingItem, setBookingItem] = useState<{ type: 'movie' | 'event'; data: Movie | Event } | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('TODAY 05');
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(MOCK_VENUES[0]);
  const [selectedShowtime, setSelectedShowtime] = useState<Showtime | null>(MOCK_VENUES[0].showtimes[0]);
  const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
  const [foodAddons, setFoodAddons] = useState<FoodAddon[]>(MOCK_FOOD_ADDONS);
  const [promoCode, setPromoCode] = useState<string>('');
  const [discountPercentage, setDiscountPercentage] = useState<number>(0);

  // Stateful Enrichable Movie Catalog, Wishlist & User Tickets
  const [movies, setMovies] = useState<Movie[]>(hydrateInitialMovies);
  const [savedItemIds, setSavedItemIds] = useState<string[]>(loadInitialSavedItems);
  const [reviewsByItem, setReviewsByItem] = useState<Record<string, Review[]>>(loadInitialReviews);
  const [myTickets, setMyTickets] = useState<DigitalTicket[]>(loadInitialTickets);

  const persistReviews = (next: Record<string, Review[]>) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / privacy mode failures gracefully
    }
  };

  const persistMovies = (next: Movie[]) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(MOVIES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / privacy mode failures gracefully
    }
  };

  const applyTmdbEnrichment = (
    movieId: string,
    payload: MovieEnrichmentPayload,
    matchConfidence?: number
  ) => {
    setMovies((prev) => {
      const next = prev.map((m) =>
        m.id === movieId ? mergeMovieMetadata(m, payload, { matchConfidence }) : m
      );
      persistMovies(next);
      return next;
    });
  };

  const importNewTmdbMovie = (
    payload: MovieEnrichmentPayload
  ): { created: boolean; movie?: Movie; reason?: string } => {
    const duplicate = findDuplicateCatalogMovie(movies, {
      tmdbId: payload.tmdbId,
      imdbId: payload.imdbId,
      title: payload.title || '',
      releaseDate: payload.releaseDate,
      releaseYear: payload.releaseYear,
    });
    if (duplicate) {
      return {
        created: false,
        movie: duplicate,
        reason: `Movie "${duplicate.title}" already exists in the catalog (ID: ${duplicate.id}).`,
      };
    }

    const baseId = slugifyMovieId(payload.title || 'movie', payload.releaseYear, payload.tmdbId);
    const uniqueId = movies.some((m) => m.id === baseId) ? `${baseId}-${payload.tmdbId}` : baseId;
    const releaseYear = payload.releaseYear || extractReleaseYear(payload.releaseDate);

    const newMovie: Movie = {
      id: uniqueId,
      tmdbId: payload.tmdbId,
      imdbId: payload.imdbId,
      imdbUrl: payload.imdbUrl,
      title: (payload.title || 'Untitled Movie').toUpperCase(),
      originalTitle: payload.originalTitle,
      tagline: payload.tagline,
      poster: payload.poster || '',
      backdrop: payload.backdrop || payload.poster || '',
      trailerUrl: payload.trailerUrl,
      rating: 0, // Do NOT fabricate an IMDb rating; TMDB rating lives strictly in tmdbRating
      voteCount: 0,
      tmdbRating: payload.tmdbRating || undefined,
      genre: payload.genres && payload.genres.length > 0 ? payload.genres : ['Drama'],
      duration: formatRuntimeMinutes(payload.runtimeMinutes) || 'TBA',
      runtimeMinutes: payload.runtimeMinutes,
      status: payload.status,
      originalLanguage: payload.originalLanguage,
      language: payload.languages && payload.languages.length > 0 ? payload.languages : ['English'],
      productionCountries: payload.productionCountries,
      productionCompanies: payload.productionCompanies,
      keywords: payload.keywords,
      certification: payload.certification || 'UA 16+',
      releaseDate: payload.releaseDate || '',
      releaseYear,
      synopsis: payload.overview || '',
      director: payload.director || 'Unknown Director',
      cast: payload.cast ? deduplicateCast(payload.cast) : [],
      crew: payload.crew ? deduplicateCrew(payload.crew) : [],
      videos: payload.videos,
      galleryImages: payload.galleryImages,
      relatedTmdbIds: payload.relatedTmdbIds,
      formats: ['2D', 'Dolby Atmos'],
      featured: false,
      trending: false,
      comingSoon: payload.status ? payload.status !== 'Released' : false,
    };

    newMovie.metadataSync = {
      provider: payload.provider,
      providerName: payload.providerName,
      externalId: String(payload.tmdbId),
      imdbId: payload.imdbId,
      status: 'synced',
      lastSyncedAt: payload.retrievedAt,
      lastAttemptAt: payload.retrievedAt,
      imageSource: payload.imageSource,
      attributionText: payload.attributionText,
      manualOverrides: [],
      missingFields: detectMissingMetadata(newMovie),
      matchConfidence: 100,
    };

    setMovies((prev) => {
      const next = [newMovie, ...prev];
      persistMovies(next);
      return next;
    });

    return { created: true, movie: newMovie };
  };

  const updateMovieMetadata = (
    movieId: string,
    patch: Partial<Movie>,
    options?: { markManualOverrideFields?: string[] }
  ) => {
    setMovies((prev) => {
      const next = prev.map((m) => {
        if (m.id !== movieId) return m;
        const existingOverrides = new Set(m.metadataSync?.manualOverrides || []);
        for (const f of options?.markManualOverrideFields || []) {
          existingOverrides.add(f);
        }
        const updated: Movie = {
          ...m,
          ...patch,
          id: m.id, // Never mutate movie ID
        };
        updated.metadataSync = {
          provider: m.metadataSync?.provider || 'manual',
          providerName: m.metadataSync?.providerName || 'Manual Edit',
          ...m.metadataSync,
          status: m.metadataSync?.status || 'manual_only',
          manualOverrides: Array.from(existingOverrides),
          missingFields: detectMissingMetadata(updated),
        };
        return updated;
      });
      persistMovies(next);
      return next;
    });
  };

  const recordSyncFailure = (movieId: string, errorMessage: string) => {
    const now = new Date().toISOString();
    setMovies((prev) => {
      const next = prev.map((m) => {
        if (m.id !== movieId) return m;
        return {
          ...m,
          metadataSync: {
            provider: m.metadataSync?.provider || 'tmdb',
            providerName: m.metadataSync?.providerName || 'TMDB (The Movie Database)',
            ...m.metadataSync,
            status: 'failed' as const,
            lastAttemptAt: now,
            error: errorMessage,
            missingFields: detectMissingMetadata(m),
          },
        };
      });
      persistMovies(next);
      return next;
    });
  };

  const markMovieNeedsReview = (movieId: string, note: string) => {
    const now = new Date().toISOString();
    setMovies((prev) => {
      const next = prev.map((m) => {
        if (m.id !== movieId) return m;
        return {
          ...m,
          metadataSync: {
            provider: m.metadataSync?.provider || 'tmdb',
            providerName: m.metadataSync?.providerName || 'TMDB (The Movie Database)',
            ...m.metadataSync,
            status: 'needs_review' as const,
            lastAttemptAt: now,
            error: note,
            missingFields: detectMissingMetadata(m),
          },
        };
      });
      persistMovies(next);
      return next;
    });
  };

  const addCatalogMovie = (draft: {
    title: string;
    synopsis?: string;
    durationMinutes?: number;
    languages?: string[];
    poster?: string;
    backdrop?: string;
    certification?: string;
    releaseDate?: string;
  }): { created: boolean; movie: Movie } => {
    const cleanTitle = draft.title.trim();
    const releaseDate = draft.releaseDate || new Date().toISOString().split('T')[0];
    const releaseYear = extractReleaseYear(releaseDate);
    const duplicate = findDuplicateCatalogMovie(movies, {
      title: cleanTitle,
      releaseDate,
      releaseYear,
    });
    if (duplicate) {
      return { created: false, movie: duplicate };
    }

    const baseId = slugifyMovieId(cleanTitle, releaseYear);
    const existingIds = new Set(movies.map((m) => m.id));
    let id = baseId;
    let counter = 2;
    while (existingIds.has(id)) {
      id = `${baseId}-${counter++}`;
    }

    const langs = draft.languages && draft.languages.length > 0 ? draft.languages : ['English'];
    const newMovie: Movie = {
      id,
      title: cleanTitle.toUpperCase(),
      poster: draft.poster || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=800&auto=format&fit=crop',
      backdrop: draft.backdrop || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=1920&auto=format&fit=crop',
      rating: 0,
      voteCount: 0,
      genre: ['Drama'],
      duration: formatRuntimeMinutes(draft.durationMinutes) || '2h 0m',
      runtimeMinutes: draft.durationMinutes || 120,
      language: langs,
      formats: ['2D', 'Dolby Atmos'],
      releaseDate,
      releaseYear,
      synopsis: draft.synopsis?.trim() || 'Synopsis will be enriched automatically from TMDB.',
      cast: [],
      director: 'TBA',
      certification: draft.certification || 'UA 16+',
      featured: false,
      comingSoon: false,
    };
    newMovie.metadataSync = {
      provider: 'tmdb',
      providerName: 'TMDB (The Movie Database)',
      status: 'pending',
      missingFields: detectMissingMetadata(newMovie),
      manualOverrides: [],
    };

    setMovies((prev) => {
      const next = [...prev, newMovie];
      persistMovies(next);
      return next;
    });

    return { created: true, movie: newMovie };
  };

  const resetMovieManualOverride = (movieId: string, field: string) => {
    setMovies((prev) => {
      const next = prev.map((m) => {
        if (m.id !== movieId || !m.metadataSync?.manualOverrides) return m;
        return {
          ...m,
          metadataSync: {
            ...m.metadataSync,
            manualOverrides: m.metadataSync.manualOverrides.filter((f) => f !== field),
          },
        };
      });
      persistMovies(next);
      return next;
    });
  };

  const getItemReviews = (itemId: string): Review[] => {
    return reviewsByItem[itemId] || [];
  };

  const submitReview = async (
    payload: ReviewSubmissionPayload
  ): Promise<{ success: boolean; error?: string }> => {
    const validation = validateRatingSubmission(payload.rating, payload.comment);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const formattedDate = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      year: 'numeric',
    }).format(new Date());

    setReviewsByItem((prev) => {
      const existingList = prev[payload.itemId] || [];
      const existingIdx = existingList.findIndex((r) => r.userId === payload.userId);
      let updatedList: Review[];

      if (existingIdx >= 0) {
        const current = existingList[existingIdx];
        const updated: Review = {
          ...current,
          rating: payload.rating,
          comment: validation.cleanedComment,
          author: payload.author,
          verified: payload.verified || current.verified,
          updatedAt: formattedDate,
        };
        updatedList = [
          updated,
          ...existingList.filter((_, idx) => idx !== existingIdx),
        ];
      } else {
        const newReview: Review = {
          id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          itemId: payload.itemId,
          itemType: payload.itemType,
          userId: payload.userId,
          author: payload.author,
          rating: payload.rating,
          date: formattedDate,
          comment: validation.cleanedComment,
          verified: payload.verified,
          helpfulCount: 0,
          helpfulBy: [],
        };
        updatedList = [newReview, ...existingList];
      }

      const next = {
        ...prev,
        [payload.itemId]: updatedList,
      };
      persistReviews(next);
      return next;
    });

    return { success: true };
  };

  const toggleReviewHelpful = (itemId: string, reviewId: string, userId: string) => {
    setReviewsByItem((prev) => {
      const list = prev[itemId];
      if (!list) return prev;
      const updatedList = list.map((review) => {
        if (review.id !== reviewId) return review;
        const currentHelpfulBy = review.helpfulBy || [];
        const alreadyMarked = currentHelpfulBy.includes(userId);
        const nextHelpfulBy = alreadyMarked
          ? currentHelpfulBy.filter((id) => id !== userId)
          : [...currentHelpfulBy, userId];
        const baseCount = Math.max(0, review.helpfulCount || 0);
        const nextCount = alreadyMarked ? Math.max(0, baseCount - 1) : baseCount + 1;
        return {
          ...review,
          helpfulCount: nextCount,
          helpfulBy: nextHelpfulBy,
        };
      });
      const next = { ...prev, [itemId]: updatedList };
      persistReviews(next);
      return next;
    });
  };

  const handleSetViewState = (newState: ViewState | ((prev: ViewState) => ViewState)) => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
    setViewState(newState);
  };

  const startBooking = (item: Movie | Event, type: 'movie' | 'event') => {
    setBookingItem({ type, data: item });
    setSelectedSeats([]);
    setPromoCode('');
    setDiscountPercentage(0);
    // Default to first venue and first showtime if movie
    if (type === 'movie') {
      setSelectedVenue(MOCK_VENUES[0]);
      setSelectedShowtime(MOCK_VENUES[0].showtimes[0]);
    } else {
      setSelectedVenue(null);
      setSelectedShowtime(null);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
    setViewState({ type: 'booking-flow', itemId: item.id, itemType: type, step: 1 });
  };

  const toggleSeatSelection = (seat: Seat) => {
    setSelectedSeats((prev) => {
      const exists = prev.some((s) => s.id === seat.id);
      if (exists) {
        return prev.filter((s) => s.id !== seat.id);
      } else {
        return [...prev, seat];
      }
    });
  };

  const updateFoodQuantity = (foodId: string, change: number) => {
    setFoodAddons((prev) =>
      prev.map((item) => {
        if (item.id === foodId) {
          const newQty = Math.max(0, item.quantity + change);
          return { ...item, quantity: newQty };
        }
        return item;
      })
    );
  };

  const applyPromoCode = (code: string): boolean => {
    const formatted = code.trim().toUpperCase();
    if (formatted === 'CINE2026' || formatted === 'ORANGE15') {
      setPromoCode(formatted);
      setDiscountPercentage(15);
      return true;
    } else if (formatted === 'VIP50') {
      setPromoCode(formatted);
      setDiscountPercentage(25);
      return true;
    }
    return false;
  };

  const clearBookingDraft = () => {
    setBookingItem(null);
    setSelectedSeats([]);
    setFoodAddons(MOCK_FOOD_ADDONS.map(f => ({ ...f, quantity: 0 })));
    setPromoCode('');
    setDiscountPercentage(0);
  };

  const completePayment = (
    paymentMethod: 'upi' | 'card' | 'netbanking' | 'wallet' = 'upi'
  ): DigitalTicket => {
    const isMovie = bookingItem?.type === 'movie';
    const title = bookingItem?.data.title || 'Special Screening';
    const poster = bookingItem?.data
      ? isMovie
        ? (bookingItem.data as Movie).poster
        : (bookingItem.data as Event).image
      : '';
    const backdrop = bookingItem?.data.backdrop || '';

    const venueName = isMovie
      ? selectedVenue?.name || 'Grand Cinema'
      : (bookingItem?.data as Event | undefined)?.venueName || 'Live Venue';
    const date = isMovie
      ? `Today (${selectedDate})`
      : (bookingItem?.data as Event | undefined)?.fullDate || selectedDate;
    const time = isMovie
      ? selectedShowtime?.time || '08:00 PM'
      : (bookingItem?.data as Event | undefined)?.time || '08:00 PM';
    const format = isMovie ? selectedShowtime?.format || 'IMAX 3D' : 'Live VIP';

    const seatNames = selectedSeats.length > 0 ? selectedSeats.map((s) => s.id) : ['Pass #01', 'Pass #02'];

    // Calculate subtotal
    const ticketBasePrice = isMovie
      ? selectedSeats.reduce((sum, s) => sum + s.price, 0)
      : selectedSeats.length * ((bookingItem?.data as Event)?.startingPrice || 65);
    const foodTotal = foodAddons.reduce((sum, f) => sum + f.price * f.quantity, 0);
    const subtotal = (ticketBasePrice || 40) + foodTotal;
    const discount = (subtotal * discountPercentage) / 100;
    const convenienceFee = 4.5;
    const finalPrice = Math.max(0, subtotal - discount + convenienceFee);

    const refCode = `CNST-${Math.floor(10000 + Math.random() * 90000)}-${selectedCity.substring(0, 2).toUpperCase()}`;

    // Record in Logical Database Schema
    const activeUser = schemaDb.getActiveUser();
    schemaDb.addBooking(
      activeUser?._id || '670000000000000000000002',
      '670000000000000000000301',
      Number(finalPrice.toFixed(2)),
      seatNames,
      paymentMethod
    );

    const newTicket: DigitalTicket = {
      ticketId: `TKT-${Math.floor(100000 + Math.random() * 900000)}`,
      bookingRef: refCode,
      type: bookingItem?.type || 'movie',
      title,
      poster,
      backdrop,
      venue: venueName,
      city: selectedCity,
      auditoriumOrHall: selectedShowtime?.auditorium || 'Main Auditorium',
      date,
      time,
      format,
      seats: seatNames,
      totalPrice: Number(finalPrice.toFixed(2)),
      qrCodeData: `${refCode}-${seatNames.join('-')}`,
      bookedAt: new Date().toISOString().split('T')[0],
      userEmail: activeUser?.email || 'koushik.hashcode@gmail.com'
    };

    setMyTickets((prev) => {
      const next = [newTicket, ...prev];
      try {
        window.localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors gracefully
      }
      return next;
    });
    clearBookingDraft();
    setViewState({ type: 'ticket-success', ticket: newTicket });
    return newTicket;
  };

  const toggleFavorite = (id: string) => {
    setSavedItemIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        window.localStorage.setItem(SAVED_ITEMS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors gracefully
      }
      return next;
    });
  };

  return (
    <BookingContext.Provider
      value={{
        viewState,
        setViewState: handleSetViewState,
        selectedCategory,
        setSelectedCategory,
        selectedCity,
        setSelectedCity,
        isSearchOpen,
        setIsSearchOpen,
        isLocationOpen,
        setIsLocationOpen,
        trailerModalUrl,
        setTrailerModalUrl,
        movies,
        events: MOCK_EVENTS,
        venues: MOCK_VENUES,
        bookingItem,
        selectedDate,
        setSelectedDate,
        selectedVenue,
        setSelectedVenue,
        selectedShowtime,
        setSelectedShowtime,
        selectedSeats,
        toggleSeatSelection,
        foodAddons,
        updateFoodQuantity,
        promoCode,
        discountPercentage,
        applyPromoCode,
        clearBookingDraft,
        completePayment,
        startBooking,
        savedItemIds,
        toggleFavorite,
        myTickets,
        reviewsByItem,
        getItemReviews,
        submitReview,
        toggleReviewHelpful,
        applyTmdbEnrichment,
        importNewTmdbMovie,
        addCatalogMovie,
        updateMovieMetadata,
        recordSyncFailure,
        markMovieNeedsReview,
        resetMovieManualOverride
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error('useBooking must be used within a BookingProvider');
  }
  return context;
};
