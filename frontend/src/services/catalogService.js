import { DEFAULT_STATE } from '../data/mockData.js';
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
      time: str.split('|')[1]?.trim() || '',
    };
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      dateDay: String(parsed.getDate()).padStart(2, '0'),
      dateMonth: MONTH_NAMES[parsed.getMonth()] || 'OCT',
      fullDate: parsed.toDateString(),
      time: '',
    };
  }
  return {
    dateDay: '—',
    dateMonth: 'TBA',
    fullDate: 'Dates to be announced',
    time: '',
  };
}

export function adaptEventToMovie(ev) {
  const id = String(ev._id || ev.id);
  const runtimeMinutes = ev.runtimeMinutes || ev.duration || null;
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
    duration: runtimeMinutes ? formatRuntimeMinutes(runtimeMinutes) : '',
    runtimeMinutes,
    language: languages,
    originalLanguage: ev.originalLanguage || ev.language,
    originalTitle: ev.originalTitle,
    certification: ev.certification || (ev.sourceUrl ? '' : ev.ageRestriction),
    releaseDate: ev.releaseDate || ev.dateLocation || '',
    releaseYear: ev.releaseYear,
    synopsis: ev.description || '',
    director: ev.director || '',
    cast: Array.isArray(ev.cast) ? ev.cast : [],
    crew: Array.isArray(ev.crew) ? ev.crew : [],
    videos: Array.isArray(ev.videos) ? ev.videos : [],
    galleryImages: Array.isArray(ev.galleryImages) ? ev.galleryImages : [],
    productionCountries: ev.productionCountries,
    productionCompanies: ev.productionCompanies,
    keywords: ev.keywords,
    relatedTmdbIds: ev.relatedTmdbIds,
    metadataSync: ev.metadataSync,
    formats: Array.isArray(ev.formats) && ev.formats.length > 0 ? ev.formats : [],
    featured: Boolean(ev.featured),
    trending: true,
    sourceUrl: ev.sourceUrl,
    featureOrder: ev.featureOrder,
    comingSoon: ev.releaseDate && /^\d{4}-\d{2}-\d{2}$/.test(ev.releaseDate)
      ? Date.parse(ev.releaseDate + 'T00:00:00+05:30') > Date.now() : Boolean(ev.comingSoon),
    basePrice: ev.basePrice || null,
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
    venueName: ev.hostname || 'Venue to be announced',
    city: ev.city || DEFAULT_STATE,
    dateDay: dateParts.dateDay,
    dateMonth: dateParts.dateMonth,
    fullDate: dateParts.fullDate,
    time: dateParts.time,
    startingPrice: null,
    sourceUrl: ev.sourceUrl,
    scheduled: false,
    language: ev.language || 'English',
    ageRestriction: ev.sourceUrl ? '' : ev.ageRestriction,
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
    if (show.status !== 'SCHEDULED' || !(new Date(show.startTime) > new Date())) continue;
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
      date: startDate.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' }),
      endTime: show.endTime,
      time: Number.isNaN(startDate.getTime())
        ? '07:30 PM'
        : startDate.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', timeStyle: 'short' }),
      format: show.format || '2D',
      language: 'English',
      price: Number(show.price ?? 320),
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
      menu: v.menu || [],
      description: v.description,
      distance: v.city,
      city: v.city,
      status: v.status,
      amenities: ['Reserved Seating'],
      formats: formats.length > 0 ? formats : [],
      showtimes: venueShows,
    };
  });
}

async function previewCatalog() {
  const response = await fetch('/catalog/preview.json');
  if (!response.ok) throw new Error('Could not load the preview catalogue.');
  const items = await response.json();
  const events = items.map(item => ({
    category: 'movies',
    city: 'India',
    hostname: 'Venue to be announced',
    dateLocation: item.releaseDate || 'Dates to be announced',
    ...item,
    _id: item.posterUrl.split('/').pop().split('.')[0],
    status: 'active',
    featured: Boolean(item.featureOrder || item.featured),
    releaseYear: item.releaseDate ? Number(item.releaseDate.slice(0, 4)) : undefined,
  }));
  return { data: { events } };
}

export const catalogService = {
  async fetchCatalog() {
    const [eventsRes, venuesRes, hallsRes, showsRes] = import.meta.env.CATALOG_PREVIEW
      ? [await previewCatalog()]
      : await Promise.all([
      apiRequest('/api/getEvents?limit=150'),
      apiRequest('/api/getVenues'),
      apiRequest('/api/halls'),
      apiRequest('/api/shows'),
    ]);

    const rawEvents = eventsRes?.data?.events || [];
    const rawVenues = venuesRes?.data || [];
    const rawHalls = hallsRes?.data || [];
    const rawShows = showsRes?.data || [];

    const venues = adaptVenuesAndShows(rawVenues, rawHalls, rawShows);
    const activeEvents = rawEvents.filter(e => e.status === 'active');
    const movies = activeEvents
      .filter((ev) => ev.category === 'movies')
      .map(adaptEventToMovie)
      .map(movie => {
        const slots = venues.flatMap(v => v.showtimes.filter(s => s.eventId === movie.id));
        const formats = slots.length ? [...new Set(slots.map(s => s.format))] : movie.formats;
        return { ...movie, scheduled: slots.length > 0, formats };
      })
      .sort((a,b) => Number(b.scheduled) - Number(a.scheduled) || (a.featureOrder || 99) - (b.featureOrder || 99));

    const events = activeEvents
      .filter((ev) => ev.category !== 'movies')
      .map(adaptEventToLiveEvent)
      .map(event => {
        const slots = venues.flatMap(venue => venue.showtimes
          .filter(show => show.eventId === event.id)
          .map(show => ({ venue, show })))
          .sort((a, b) => new Date(a.show.startTime) - new Date(b.show.startTime));
        if (!slots.length) return event.sourceUrl ? event : { ...event, fullDate: 'Schedule pending', dateDay: '—', dateMonth: 'TBA', time: 'TBA' };
        const { venue, show } = slots[0];
        const date = new Date(show.startTime);
        const timeZone = 'Asia/Kolkata';
        return { ...event, scheduled: true, fullDate: show.date, time: show.time, city: venue.city, venueName: venue.name,
          dateDay: date.toLocaleDateString('en-IN', { timeZone, day: '2-digit' }),
          dateMonth: date.toLocaleDateString('en-IN', { timeZone, month: 'short' }).toUpperCase(),
          startingPrice: Math.min(...slots.map(slot => slot.show.price)) };
      });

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
