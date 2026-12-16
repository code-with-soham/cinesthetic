import { readState, rememberState } from '../utils/location.js';
import { DEFAULT_STATE } from '../data/mockData.js';
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { catalogService, adaptEventToMovie } from '../services/catalogService.js';
import { loadCheckout, openCheckout } from '../services/razorpay.js';
import { bookingService } from '../services/bookingService.js';
import { reviewService } from '../services/reviewService.js';
import { authService } from '../services/authService.js';
import { useAuth } from './AuthContext.jsx';
import { validateRatingSubmission } from '../utils/ratings.js';
import {
  mergeMovieMetadata,
  findDuplicateCatalogMovie,
  detectMissingMetadata,
  extractReleaseYear,
  formatRuntimeMinutes,
  deduplicateCast,
  deduplicateCrew,
} from '../utils/metadata.js';

const BookingContext = createContext(undefined);

function adaptBookingToTicket(b, userEmail) {
  return {
    ticketId: String(b._id),
    bookingId: String(b._id),
    bookingRef: b.bookingRef,
    groupId: b.groupId,
    hasOrder: Boolean(b.razorpayOrderId),
    type: b.itemType || 'movie',
    title: b.eventTitle,
    poster: b.eventPoster || '',
    backdrop: b.eventPoster || '',
    venue: b.venueName || 'CINESTHETIC Venue',
    city: '',
    auditoriumOrHall: b.hallName || 'Main Hall',
    date: b.showDateLabel || (b.bookedAt ? new Date(b.bookedAt).toDateString() : 'Upcoming'),
    time: b.showTimeLabel || '07:30 PM',
    format: b.format || '2D',
    seats: Array.isArray(b.seatLabels) && b.seatLabels.length > 0 ? b.seatLabels : ['PASS-1'],
    totalPrice: Number(b.totalAmount || 0),
    status: b.status || 'confirmed',
    qrCodeData: `${b.bookingRef}-${(b.seatLabels || []).join('-')}`,
    bookedAt: b.bookedAt ? new Date(b.bookedAt).toISOString().split('T')[0] : '',
    userEmail: userEmail || '',
  };
}

export const BookingProvider = ({ children }) => {
  const { currentUser, isAuthenticated, setCurrentUser } = useAuth();

  const [viewState, setViewState] = useState(() => {
    const invite = /^#group=([a-zA-Z0-9_-]{24})$/.exec(window.location.hash);
    return invite ? {type:'group',code:invite[1]} : {type:'home'};
  });
  useEffect(()=>{
    if(viewState.type==='group')history.replaceState(null,'','#group='+viewState.code);
    else if(location.hash.startsWith('#group='))history.replaceState(null,'',location.pathname+location.search);
  },[viewState]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCity, setSelectedCity] = useState(readState);
  useEffect(() => rememberState(selectedCity), [selectedCity]);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [trailerModalUrl, setTrailerModalUrl] = useState(null);

  const [movies, setMovies] = useState([]);
  const [events, setEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [halls, setHalls] = useState([]);
  const [shows, setShows] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(null);

  const [bookingItem, setBookingItem] = useState(null);
  const [selectedDate, setSelectedDate] = useState('TODAY');
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [selectedShowtime, setSelectedShowtime] = useState(null);
  const [holdUntil, setHoldUntil] = useState(null);
  const pending = useRef(null);
  const paymentInProgress = useRef(false);
  const [checkoutLocked, setCheckoutLocked] = useState(false);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [foodAddons, setFoodAddons] = useState([]);
  useEffect(() => {
    setFoodAddons((selectedVenue?.menu || []).map(item => ({ ...item, quantity: 0 })));
  }, [selectedVenue?.id, bookingItem?.data.id]);
  const [promoCode, setPromoCode] = useState('');
  const [discountPercentage, setDiscountPercentage] = useState(0);

  const [savedItemIds, setSavedItemIds] = useState([]);
  const [reviewsByItem, setReviewsByItem] = useState({});
  const [myTickets, setMyTickets] = useState([]);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const data = await catalogService.fetchCatalog();
      setMovies(data.movies);
      setEvents(data.events);
      setVenues(data.venues);
      setHalls(data.halls);
      setShows(data.shows);
    } catch (err) {
      setCatalogError(err?.message || 'Unable to load catalog from backend.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshReviews = useCallback(async () => {
    try {
      const list = await reviewService.getAllReviews();
      const grouped = {};
      for (const r of list) {
        if (!grouped[r.itemId]) grouped[r.itemId] = [];
        grouped[r.itemId].push(r);
      }
      setReviewsByItem(grouped);
    } catch {
      // Keep existing reviews on transient errors
    }
  }, []);

  const refreshMyBookings = useCallback(async () => {
    if (!isAuthenticated) {
      setMyTickets([]);
      return;
    }
    try {
      const bookings = await bookingService.getMyBookings();
      setMyTickets(bookings.map((b) => adaptBookingToTicket(b, currentUser?.email)));
    } catch {
      setMyTickets([]);
    }
  }, [isAuthenticated, currentUser?.email]);

  useEffect(() => {
    void refreshCatalog();
    if (!import.meta.env.CATALOG_PREVIEW) void refreshReviews();
  }, [refreshCatalog, refreshReviews]);

  useEffect(() => {
    if (isAuthenticated && currentUser) {
      setSavedItemIds(Array.isArray(currentUser.savedItemIds) ? currentUser.savedItemIds : []);
      void refreshMyBookings();
    } else {
      setSavedItemIds([]);
      setMyTickets([]);
    }
  }, [isAuthenticated, currentUser, refreshMyBookings]);

  const applyTmdbEnrichment = async (movieId, payload, matchConfidence) => {
    const existing = movies.find((m) => m.id === movieId);
    if (!existing) return;
    const merged = mergeMovieMetadata(existing, payload, { matchConfidence });

    setMovies((prev) => prev.map((m) => (m.id === movieId ? merged : m)));

    try {
      await catalogService.updateEvent(movieId, {
        title: merged.title,
        originalTitle: merged.originalTitle,
        tagline: merged.tagline,
        description: merged.synopsis,
        releaseDate: merged.releaseDate,
        releaseYear: merged.releaseYear,
        duration: merged.runtimeMinutes || existing.runtimeMinutes || 120,
        runtimeMinutes: merged.runtimeMinutes,
        originalLanguage: merged.originalLanguage,
        languages: merged.language,
        genres: merged.genre,
        productionCountries: merged.productionCountries,
        productionCompanies: merged.productionCompanies,
        keywords: merged.keywords,
        certification: merged.certification,
        posterUrl: merged.poster,
        backdropUrl: merged.backdrop,
        image: merged.poster ? [merged.poster] : undefined,
        galleryImages: merged.galleryImages,
        cast: merged.cast,
        crew: merged.crew,
        director: merged.director,
        videos: merged.videos,
        trailerUrl: merged.trailerUrl,
        tmdbId: merged.tmdbId,
        imdbId: merged.imdbId,
        imdbUrl: merged.imdbUrl,
        tmdbRating: merged.tmdbRating,
        imdbRating: merged.imdbRating,
        relatedTmdbIds: merged.relatedTmdbIds,
        metadataSync: merged.metadataSync,
      });
    } catch {
      // Surface sync state even if backend call fails
    }
  };

  const importNewTmdbMovie = async (payload) => {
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

    const releaseYear = payload.releaseYear || extractReleaseYear(payload.releaseDate);
    const runtime = payload.runtimeMinutes || 120;
    const languages =
      payload.languages && payload.languages.length > 0 ? payload.languages : ['English'];

    const eventPayload = {
      title: (payload.title || 'Untitled Movie').toUpperCase(),
      category: 'movies',
      dateLocation: payload.releaseDate || new Date().toISOString().split('T')[0],
      city: selectedCity || DEFAULT_STATE,
      duration: runtime,
      runtimeMinutes: runtime,
      language: languages[0],
      languages,
      originalLanguage: payload.originalLanguage,
      originalTitle: payload.originalTitle,
      organizer: payload.productionCompanies?.[0] || 'CINESTHETIC Pictures',
      hostname: venues[0]?.name || 'Venue to be announced',
      description: payload.overview || 'Curated cinema release.',
      tagline: payload.tagline,
      posterUrl:
        payload.poster,
      backdropUrl: payload.backdrop || payload.poster || '',
      image: [
        payload.poster,
      ],
      status: 'active',
      ageRestriction: 'All ages',
      certification: payload.certification || 'UA 16+',
      releaseDate: payload.releaseDate || '',
      releaseYear,
      genres: payload.genres && payload.genres.length > 0 ? payload.genres : ['Drama'],
      formats: ['2D', 'Dolby Atmos'],
      director: payload.director || 'Unknown Director',
      cast: payload.cast ? deduplicateCast(payload.cast) : [],
      crew: payload.crew ? deduplicateCrew(payload.crew) : [],
      videos: payload.videos,
      galleryImages: payload.galleryImages,
      trailerUrl: payload.trailerUrl,
      tmdbId: payload.tmdbId,
      imdbId: payload.imdbId,
      imdbUrl: payload.imdbUrl,
      tmdbRating: payload.tmdbRating || null,
      relatedTmdbIds: payload.relatedTmdbIds,
      productionCountries: payload.productionCountries,
      productionCompanies: payload.productionCompanies,
      keywords: payload.keywords,
      comingSoon: payload.status ? payload.status !== 'Released' : false,
      basePrice: 320,
      metadataSync: {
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
        matchConfidence: 100,
      },
    };

    const created = await catalogService.createMovieEvent(eventPayload);
    const adapted = adaptEventToMovie(created);
    adapted.metadataSync = {
      ...adapted.metadataSync,
      missingFields: detectMissingMetadata(adapted),
    };
    setMovies((prev) => [adapted, ...prev]);
    return { created: true, movie: adapted };
  };

  const addCatalogMovie = async (draft) => {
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

    const langs = draft.languages && draft.languages.length > 0 ? draft.languages : ['English'];
    const runtime = draft.durationMinutes || 120;
    const posterUrl =
      draft.poster;
    if (!posterUrl) throw new Error('Please add a poster before publishing.');

    const created = await catalogService.createMovieEvent({
      title: cleanTitle.toUpperCase(),
      category: 'movies',
      dateLocation: releaseDate,
      city: selectedCity || DEFAULT_STATE,
      duration: runtime,
      runtimeMinutes: runtime,
      language: langs[0],
      languages: langs,
      organizer: 'CINESTHETIC Studio',
      hostname: venues[0]?.name || 'Venue to be announced',
      description: draft.synopsis?.trim() || 'Synopsis will be enriched automatically from TMDB.',
      posterUrl,
      backdropUrl:
        draft.backdrop || posterUrl,
      image: [posterUrl],
      status: 'active',
      ageRestriction: 'All ages',
      certification: draft.certification || 'UA 16+',
      releaseDate,
      releaseYear,
      genres: ['Drama'],
      formats: ['2D', 'Dolby Atmos'],
      director: 'TBA',
      basePrice: 320,
      metadataSync: {
        provider: 'tmdb',
        providerName: 'TMDB (The Movie Database)',
        status: 'pending',
        manualOverrides: [],
      },
    });

    const adapted = adaptEventToMovie(created);
    setMovies((prev) => [...prev, adapted]);
    return { created: true, movie: adapted };
  };

  const updateMovieMetadata = async (movieId, patch, options) => {
    const existing = movies.find((m) => m.id === movieId);
    if (!existing) return;

    const existingOverrides = new Set(existing.metadataSync?.manualOverrides || []);
    for (const f of options?.markManualOverrideFields || []) {
      existingOverrides.add(f);
    }

    const updated = {
      ...existing,
      ...patch,
      id: existing.id,
    };
    updated.metadataSync = {
      provider: existing.metadataSync?.provider || 'manual',
      providerName: existing.metadataSync?.providerName || 'Manual Edit',
      ...existing.metadataSync,
      status: existing.metadataSync?.status || 'manual_only',
      manualOverrides: Array.from(existingOverrides),
      missingFields: detectMissingMetadata(updated),
    };

    setMovies((prev) => prev.map((m) => (m.id === movieId ? updated : m)));

    try {
      await catalogService.updateEvent(movieId, {
        title: updated.title,
        tagline: updated.tagline,
        description: updated.synopsis,
        director: updated.director,
        certification: updated.certification,
        releaseDate: updated.releaseDate,
        posterUrl: updated.poster,
        backdropUrl: updated.backdrop,
        trailerUrl: updated.trailerUrl,
        imdbUrl: updated.imdbUrl,
        imdbId: updated.imdbId,
        metadataSync: updated.metadataSync,
      });
    } catch {
      // Ignore if offline
    }
  };

  const recordSyncFailure = (movieId, errorMessage) => {
    const now = new Date().toISOString();
    setMovies((prev) =>
      prev.map((m) => {
        if (m.id !== movieId) return m;
        return {
          ...m,
          metadataSync: {
            provider: m.metadataSync?.provider || 'tmdb',
            providerName: m.metadataSync?.providerName || 'TMDB (The Movie Database)',
            ...m.metadataSync,
            status: 'failed',
            lastAttemptAt: now,
            error: errorMessage,
            missingFields: detectMissingMetadata(m),
          },
        };
      })
    );
  };

  const markMovieNeedsReview = (movieId, note) => {
    const now = new Date().toISOString();
    setMovies((prev) =>
      prev.map((m) => {
        if (m.id !== movieId) return m;
        return {
          ...m,
          metadataSync: {
            provider: m.metadataSync?.provider || 'tmdb',
            providerName: m.metadataSync?.providerName || 'TMDB (The Movie Database)',
            ...m.metadataSync,
            status: 'needs_review',
            lastAttemptAt: now,
            error: note,
            missingFields: detectMissingMetadata(m),
          },
        };
      })
    );
  };

  const resetMovieManualOverride = async (movieId, field) => {
    const target = movies.find((m) => m.id === movieId);
    if (!target || !target.metadataSync?.manualOverrides) return;
    const nextSync = {
      ...target.metadataSync,
      manualOverrides: target.metadataSync.manualOverrides.filter((f) => f !== field),
    };
    setMovies((prev) =>
      prev.map((m) => (m.id === movieId ? { ...m, metadataSync: nextSync } : m))
    );
    try {
      await catalogService.updateEvent(movieId, { metadataSync: nextSync });
    } catch {
      // Ignore transient error
    }
  };

  const getItemReviews = (itemId) => reviewsByItem[itemId] || [];

  const submitReview = async (payload) => {
    const validation = validateRatingSubmission(payload.rating, payload.comment);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    try {
      const saved = await reviewService.submitReview({
        itemId: payload.itemId,
        itemType: payload.itemType,
        rating: payload.rating,
        comment: validation.cleanedComment,
      });

      setReviewsByItem((prev) => {
        const list = prev[payload.itemId] || [];
        const filtered = list.filter((r) => r.userId !== saved.userId && r.id !== saved.id);
        return {
          ...prev,
          [payload.itemId]: [saved, ...filtered],
        };
      });
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err?.message || 'Sign in to publish a community review.',
      };
    }
  };

  const toggleReviewHelpful = async (itemId, reviewId) => {
    if (!isAuthenticated) return;
    try {
      const updated = await reviewService.toggleHelpful(reviewId);
      setReviewsByItem((prev) => ({
        ...prev,
        [itemId]: (prev[itemId] || []).map((r) => (r.id === reviewId ? updated : r)),
      }));
    } catch {
      // Ignore if unauthenticated
    }
  };

  const handleSetViewState = async (newState) => {
    if (paymentInProgress.current) return;
    if (viewState.type === 'booking-flow' && viewState.step === 3 && newState.step !== 3) {
      if (pending.current) {
        if (!pending.current.proof) {
          await bookingService.cancelBooking(pending.current._id).catch(() => {});
        }
        pending.current = null;
        setCheckoutLocked(false);
        void refreshMyBookings();
      } else if (holdUntil) {
        await bookingService.releaseSeats(selectedShowtime.id, selectedSeats.map(s => s._id)).catch(() => {});
      }
      setHoldUntil(null);
      setSelectedSeats([]);
    }
    if (newState.step === 1) setSelectedSeats([]);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
    setViewState(newState);
  };

  useEffect(() => {
    const openInvitation=()=>{
      const invite=/^#group=([a-zA-Z0-9_-]{24})$/.exec(location.hash);
      if(invite)void handleSetViewState({type:'group',code:invite[1]});
    };
    window.addEventListener('hashchange',openInvitation);
    return ()=>window.removeEventListener('hashchange',openInvitation);
  });

  const startBooking = async (item, type) => {
    if (!item.scheduled) {
      return handleSetViewState(type === 'movie'
        ? { type: 'movie-detail', movieId: item.id }
        : { type: 'event-detail', eventId: item.id });
    }
    if (paymentInProgress.current) return;
    if (viewState.type === 'booking-flow' && viewState.step === 3) {
      await handleSetViewState({ type: 'home' });
    }
    setBookingItem({ type, data: item });
    setSelectedSeats([]);
    setPromoCode('');
    setDiscountPercentage(0);
    const slots = venues.flatMap(venue => venue.showtimes
      .filter(show => show.eventId === item.id && new Date(show.startTime) > new Date())
      .map(show => ({ venue, show })))
      .sort((a, b) => Number(b.venue.city === selectedCity) - Number(a.venue.city === selectedCity)
        || new Date(a.show.startTime) - new Date(b.show.startTime));
    setSelectedVenue(slots[0]?.venue || null);
    setSelectedShowtime(slots[0]?.show || null);
    setSelectedDate(slots[0]?.show.date || '');
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
    setViewState({ type: 'booking-flow', itemId: item.id, itemType: type, step: 1 });
  };

  const toggleSeatSelection = (seat) => {
    setSelectedSeats((prev) => {
      const exists = prev.some((s) => s.id === seat.id);
      if (exists) {
        return prev.filter((s) => s.id !== seat.id);
      }
      return [...prev, seat];
    });
  };

  const updateFoodQuantity = (foodId, change) => {
    setFoodAddons((prev) =>
      prev.map((item) => {
        if (item.id === foodId) {
          const newQty = Math.min(99, Math.max(0, item.quantity + change));
          return { ...item, quantity: newQty };
        }
        return item;
      })
    );
  };

  const applyPromoCode = (code) => {
    const formatted = code.trim().toUpperCase();
    if (formatted === 'CINE2026' || formatted === 'ORANGE15') {
      setPromoCode(formatted);
      setDiscountPercentage(15);
      return true;
    }
    if (formatted === 'VIP50') {
      setPromoCode(formatted);
      setDiscountPercentage(25);
      return true;
    }
    setPromoCode('');
    setDiscountPercentage(0);
    return false;
  };

  const clearBookingDraft = () => {
    setBookingItem(null);
    setSelectedSeats([]);
    setPromoCode('');
    setDiscountPercentage(0);
  };

  const completePayment = async (expectedTotal) => {
    if (paymentInProgress.current) return;
    paymentInProgress.current = true;
    try {
      return await payForSelection(expectedTotal);
    } finally {
      paymentInProgress.current = false;
    }
  };

  const payForSelection = async (expectedTotal) => {
    if (!pending.current) {
      await bookingService.checkGateway();
      await loadCheckout();
      pending.current = await bookingService.createBooking({
        eventId: bookingItem.data.id,
        showId: selectedShowtime.id,
        seatIds: selectedSeats.map(s => s._id),
        foodAddons: foodAddons.filter(f => f.quantity > 0).map(({ id, quantity }) => ({ id, quantity })),
        promoCode,
        expectedTotal,
      });
      setCheckoutLocked(true);
    }
    const draft = pending.current;
    if (!draft.proof) {
      const order = await bookingService.createOrder(draft._id);
      draft.proof = await openCheckout(order, currentUser, draft);
    }
    const { booking: confirmedBooking } = await bookingService.processPayment(draft._id, draft.proof);
    pending.current = null;
    setHoldUntil(null);
    setCheckoutLocked(false);
    const newTicket = adaptBookingToTicket(confirmedBooking, currentUser?.email);
    setMyTickets((prev) => [newTicket, ...prev.filter(t => t.ticketId !== newTicket.ticketId)]);
    clearBookingDraft();
    setViewState({ type: 'ticket-success', ticket: newTicket });
    return newTicket;
  };

  const cancelUserBooking = async (bookingId) => {
    const updated = await bookingService.cancelBooking(bookingId);
    setMyTickets((prev) =>
      prev.map((t) =>
        t.bookingId === bookingId || t.ticketId === bookingId
          ? { ...t, status: updated.status }
          : t
      )
    );
    return updated;
  };

  const toggleFavorite = async (id) => {
    setSavedItemIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    if (isAuthenticated) {
      try {
        const updatedIds = await authService.toggleSavedItem(id);
        setSavedItemIds(updatedIds);
        setCurrentUser((prev) => (prev ? { ...prev, savedItemIds: updatedIds } : prev));
      } catch {
        // Keep optimistic state if transient error
      }
    }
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
        events,
        venues,
        halls,
        shows,
        catalogLoading,
        catalogError,
        refreshCatalog,
        bookingItem,
        selectedDate,
        setSelectedDate,
        selectedVenue,
        setSelectedVenue,
        selectedShowtime,
        setSelectedShowtime,
        selectedSeats,
        toggleSeatSelection,
        setSelectedSeats,
        holdUntil,
        setHoldUntil,
        checkoutLocked,
        foodAddons,
        updateFoodQuantity,
        promoCode,
        discountPercentage,
        applyPromoCode,
        clearBookingDraft,
        completePayment,
        cancelUserBooking,
        startBooking,
        savedItemIds,
        toggleFavorite,
        myTickets,
        refreshMyBookings,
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
        resetMovieManualOverride,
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
