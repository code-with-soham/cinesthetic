import { buildApiUrl, getAuthToken } from './apiClient.js';

export class MetadataApiClientError extends Error {
  constructor(code, message, status, retryAfterSeconds) {
    super(message);
    this.name = 'MetadataApiClientError';
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function parseJsonResponse(res) {
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    throw new MetadataApiClientError(
      body?.code || 'UPSTREAM_ERROR',
      body?.message || `Metadata request failed (${res.status}).`,
      res.status,
      body?.retryAfterSeconds
    );
  }

  return body;
}

export const metadataClient = {
  async getStatus() {
    const res = await fetch(buildApiUrl('/api/metadata/status'));
    return parseJsonResponse(res);
  },

  async searchMovies(params, adminToken) {
    const qs = new URLSearchParams();
    qs.set('q', params.query.trim());
    if (params.year !== undefined && String(params.year).trim()) {
      qs.set('year', String(params.year).trim());
    }
    if (params.language && params.language.trim()) {
      qs.set('language', params.language.trim());
    }
    if (params.page) {
      qs.set('page', String(params.page));
    }

    const token = adminToken || getAuthToken();
    const res = await fetch(buildApiUrl(`/api/metadata/search?${qs.toString()}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return parseJsonResponse(res);
  },

  async matchMovie(payload, adminToken) {
    const token = adminToken || getAuthToken();
    const res = await fetch(buildApiUrl('/api/metadata/match'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    return parseJsonResponse(res);
  },

  async getMovieDetails(tmdbId, options) {
    const qs = new URLSearchParams();
    if (options?.castPage) qs.set('castPage', String(options.castPage));
    if (options?.castLimit) qs.set('castLimit', String(options.castLimit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await fetch(buildApiUrl(`/api/metadata/movie/${tmdbId}${suffix}`));
    return parseJsonResponse(res);
  },

  async getMovieCredits(tmdbId) {
    const res = await fetch(buildApiUrl(`/api/metadata/movie/${tmdbId}/credits`));
    return parseJsonResponse(res);
  },

  async getMovieImages(tmdbId) {
    const res = await fetch(buildApiUrl(`/api/metadata/movie/${tmdbId}/images`));
    return parseJsonResponse(res);
  },

  async getMovieVideos(tmdbId) {
    const res = await fetch(buildApiUrl(`/api/metadata/movie/${tmdbId}/videos`));
    return parseJsonResponse(res);
  },

  async getPersonDetails(tmdbPersonId) {
    const res = await fetch(buildApiUrl(`/api/metadata/person/${tmdbPersonId}`));
    return parseJsonResponse(res);
  },

  async getPersonFilmography(tmdbPersonId) {
    const res = await fetch(buildApiUrl(`/api/metadata/person/${tmdbPersonId}/filmography`));
    return parseJsonResponse(res);
  },

  async clearServerCache(adminToken) {
    const token = adminToken || getAuthToken();
    const res = await fetch(buildApiUrl('/api/metadata/cache/clear'), {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return parseJsonResponse(res);
  },
};
