import { apiRequest } from './apiClient.js';
import { formatRuntimeMinutes } from '../utils/metadata.js';

const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function parseEventDateParts(dateLocation) {
  const str = String(dateLocation || '');
  const match = str.match(/(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})/);
  if (match) {
    return {
      dateDay: match[1].padStart(2, '0'),
      dateMonth: match[2].toUpperCase(),
      fullDate: str.split('|')[0].trim(),
      time: str.split('|')[1]?.trim() || '07:30 PM',
    };
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      dateDay: String(parsed.getDate()).padStart(2, '0'),
      dateMonth: MONTH_NAMES[parsed.getMonth()] || 'OCT',
      fullDate: parsed.toDateString(),
      time: '07:30 PM',
    };
  }
  return {
    dateDay: '24',
    dateMonth: 'OCT',
    fullDate: str || 'Upcoming',
    time: '07:30 PM',
  };
}

export function adaptEventToMovie(ev) {
  const id = String(ev._id || ev.id);
  const runtimeMinutes = ev.runtimeMinutes || ev.duration || 140;
  const languages =
    Array.isArray(ev.languages) && ev.languages.length > 0
      ? ev.languages
      : ev.language
      ? [ev.language]
      : ['English'];

  return {
    id,
    _id: id,
    title: ev.title,
    subtitle: ev.tagline || '',
    tagline: ev.tagline || '',
    poster: ev.posterUrl || ev.image?.[0] || '',
    backdrop: ev.backdropUrl || ev.image?.[0] || ev.posterUrl || '',
    trailerUrl: ev.trailerUrl || '',
    imdbUrl: ev.imdbUrl || '',
    imdbId: ev.imdbId,
    tmdbId: ev.tmdbId,
    rating: Number(ev.externalRating || ev.tmdbRating?.score || 0),
    voteCount: Number(ev.externalVoteCount || ev.tmdbRating?.voteCount || 0),
    tmdbRating: ev.tmdbRating || null,
    imdbRating: ev.imdbRating || (ev.externalRating
      ? {
          source: 'imdb',
          label: 'IMDb Reference',
          score: ev.externalRating,
          scale: 10,
          voteCount: ev.externalVoteCount || 0,
        }
      : undefined),
    genre: Array.isArray(ev.genres) && ev.genres.length > 0 ? ev.genres : ['Cinema'],
    duration: formatRuntimeMinutes(runtimeMinutes) || `${runtimeMinutes}m`,
    runtimeMinutes,
    language: languages,
    originalLanguage: ev.originalLanguage,
    originalTitle: ev.originalTitle,
    certification: ev.certification || ev.ageRestriction || 'UA',
    releaseDate: ev.releaseDate || ev.dateLocation || '',
    releaseYear: ev.releaseYear,
    synopsis: ev.description || '',
    director: ev.director || ev.organizer || 'Director',
    cast: Array.isArray(ev.cast) ? ev.cast : [],
    crew: Array.isArray(ev.crew) ? ev.crew : [],
    videos: Array.isArray(ev.videos) ? ev.videos : [],
    galleryImages: Array.isArray(ev.galleryImages) ? ev.galleryImages : [],
    productionCountries: ev.productionCountries,
    productionCompanies: ev.productionCompanies,
    keywords: ev.keywords,
    relatedTmdbIds: ev.relatedTmdbIds,
    metadataSync: ev.metadataSync,
    formats: Array.isArray(ev.formats) && ev.formats.length > 0 ? ev.formats : ['IMAX 3D', 'Dolby Atmos', '2D'],
    featured: Boolean(ev.featured),
    trending: true,
    comingSoon: Boolean(ev.comingSoon),
    basePrice: ev.basePrice || 320,
    city: ev.city,
    status: ev.status,
  };
}

export function adaptEventToLiveEvent(ev) {
  const id = String(ev._id || ev.id);
  const dateParts = parseEventDateParts(ev.dateLocation);
  return {
    id,
    _id: id,
    title: ev.title,
    category: ev.category || 'concerts',
    image: ev.posterUrl || ev.image?.[0] || '',
    backdrop: ev.backdropUrl || ev.image?.[0] || ev.posterUrl || '',
    artist: ev.director || ev.organizer || 'Featured Artist',
    venueName: ev.hostname || ev.dateLocation || 'CINESTHETIC Arena',
    city: ev.city || 'Maharashtra',
    dateDay: dateParts.dateDay,
    dateMonth: dateParts.dateMonth,
    fullDate: dateParts.fullDate,
    time: dateParts.time,
    startingPrice: Number(ev.basePrice || 1499),
    language: ev.language || 'English',
    ageRestriction: ev.ageRestriction || 'All ages',
    synopsis: ev.description || '',
    featured: Boolean(ev.featured),
    trending: true,
    organizer: ev.organizer || 'CINESTHETIC Live',
    status: ev.status,
  };
}

export function adaptVenuesAndShows(backendVenues, backendHalls, backendShows) {
  const hallMap = new Map((backendHalls || []).map((h) => [String(h._id), h]));
  const showsByVenue = new Map();

  for (const show of backendShows || []) {
    if (show.status === 'CANCELLED') continue;
    const hall = hallMap.get(String(show.hallId));
    if (!hall) continue;
    const venueId = String(hall.venueId);
    const list = showsByVenue.get(venueId) || [];
    const startDate = new Date(show.startTime);
    list.push({
      id: String(show._id),
      _id: String(show._id),
      eventId: String(show.eventId),
      hallId: String(show.hallId),
      startTime: show.startTime,
      endTime: show.endTime,
      time: Number.isNaN(startDate.getTime())
        ? '07:30 PM'
        : startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      format: show.format || '2D',
      language: 'English',
      price: Number(show.price || 320),
      status: 'available',
      auditorium: hall.name,
    });
    showsByVenue.set(venueId, list);
  }

  return (backendVenues || []).map((v) => {
    const id = String(v._id || v.id);
    const venueShows = showsByVenue.get(id) || [];
    const formats = Array.from(new Set(venueShows.map((s) => s.format).filter(Boolean)));
    return {
      id,
      _id: id,
      name: v.name,
      address: v.address,
      description: v.description,
      distance: v.city,
      city: v.city,
      status: v.status,
      amenities: ['Dolby Atmos', 'Laser Projection', 'Reserved Seating'],
      formats: formats.length > 0 ? formats : ['IMAX 3D', 'Dolby Atmos', '2D'],
      showtimes: venueShows,
    };
  });
}

export const catalogService = {
  async fetchCatalog() {
    const [eventsRes, venuesRes, hallsRes, showsRes] = await Promise.all([
      apiRequest('/api/getEvents?limit=150'),
      apiRequest('/api/getVenues'),
      apiRequest('/api/halls'),
      apiRequest('/api/shows'),
    ]);

    const rawEvents = eventsRes?.data?.events || [];
    const rawVenues = venuesRes?.data || [];
    const rawHalls = hallsRes?.data || [];
    const rawShows = showsRes?.data || [];

    const movies = rawEvents
      .filter((ev) => ev.category === 'movies')
      .map(adaptEventToMovie);

    const events = rawEvents
      .filter((ev) => ev.category !== 'movies')
      .map(adaptEventToLiveEvent);

    const venues = adaptVenuesAndShows(rawVenues, rawHalls, rawShows);

    return {
      movies,
      events,
      venues,
      halls: rawHalls,
      shows: rawShows,
      rawEvents,
    };
  },

  async createMovieEvent(payload) {
    const res = await apiRequest('/api/createEvents', {
      method: 'POST',
      body: payload,
    });
    return res.data;
  },

  async updateEvent(eventId, payload) {
    const res = await apiRequest(`/api/updateEvents/${encodeURIComponent(eventId)}`, {
      method: 'PUT',
      body: payload,
    });
    return res.data;
  },
};
