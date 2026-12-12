import {
  MovieMatchResult,
  MovieEnrichmentPayload,
  SearchMatchCandidate,
} from '../utils/metadata';
import { PersonProfile } from '../types';

export interface MetadataStatusResponse {
  provider: 'tmdb';
  providerName: string;
  configured: boolean;
  authMode: 'access_token' | 'api_key' | 'none';
  attributionText: string;
  commercialLicenseNote: string;
  cacheTtlMinutes: {
    search: number;
    details: number;
    person: number;
  };
  cacheEntries: number;
}

export interface MetadataSearchResponse {
  query: string;
  page: number;
  totalPages: number;
  totalResults: number;
  results: SearchMatchCandidate[];
  cached: boolean;
}

export interface MetadataMovieResponse {
  movie: MovieEnrichmentPayload;
  castPagination: {
    page: number;
    limit: number;
    totalCast: number;
    hasMore: boolean;
  };
  cached: boolean;
}

export interface MetadataPersonResponse {
  person: PersonProfile;
  cached: boolean;
}

export class MetadataApiClientError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly retryAfterSeconds?: number;

  constructor(code: string, message: string, status: number, retryAfterSeconds?: number) {
    super(message);
    this.name = 'MetadataApiClientError';
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  let body: any = null;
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

  return body as T;
}

export const metadataClient = {
  async createAdminSession(email: string, password: string): Promise<string | null> {
    try {
      const res = await fetch('/api/metadata/admin-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return typeof data?.token === 'string' ? data.token : null;
    } catch {
      return null;
    }
  },

  async revokeAdminSession(adminToken: string | null): Promise<void> {
    if (!adminToken) return;
    try {
      await fetch('/api/metadata/admin-session/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
    } catch {
      // Ignore network errors during logout cleanup
    }
  },

  async getStatus(): Promise<MetadataStatusResponse> {
    const res = await fetch('/api/metadata/status');
    return parseJsonResponse<MetadataStatusResponse>(res);
  },

  async searchMovies(
    params: { query: string; year?: string | number; language?: string; page?: number },
    adminToken: string | null
  ): Promise<MetadataSearchResponse> {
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

    const res = await fetch(`/api/metadata/search?${qs.toString()}`, {
      headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
    });
    return parseJsonResponse<MetadataSearchResponse>(res);
  },

  async matchMovie(
    payload: {
      title: string;
      originalTitle?: string;
      releaseDate?: string;
      releaseYear?: number;
      originalLanguage?: string;
      language?: string[];
      tmdbId?: number;
      imdbId?: string;
      imdbUrl?: string;
    },
    adminToken: string | null
  ): Promise<MovieMatchResult> {
    const res = await fetch('/api/metadata/match', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    return parseJsonResponse<MovieMatchResult>(res);
  },

  async getMovieDetails(
    tmdbId: number,
    options?: { castPage?: number; castLimit?: number }
  ): Promise<MetadataMovieResponse> {
    const qs = new URLSearchParams();
    if (options?.castPage) qs.set('castPage', String(options.castPage));
    if (options?.castLimit) qs.set('castLimit', String(options.castLimit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await fetch(`/api/metadata/movie/${tmdbId}${suffix}`);
    return parseJsonResponse<MetadataMovieResponse>(res);
  },

  async getMovieCredits(tmdbId: number) {
    const res = await fetch(`/api/metadata/movie/${tmdbId}/credits`);
    return parseJsonResponse<{ tmdbId: number; cast: any[]; crew: any[]; cached: boolean }>(res);
  },

  async getMovieImages(tmdbId: number) {
    const res = await fetch(`/api/metadata/movie/${tmdbId}/images`);
    return parseJsonResponse<{ tmdbId: number; poster?: string; backdrop?: string; galleryImages: any[]; cached: boolean }>(res);
  },

  async getMovieVideos(tmdbId: number) {
    const res = await fetch(`/api/metadata/movie/${tmdbId}/videos`);
    return parseJsonResponse<{ tmdbId: number; videos: any[]; cached: boolean }>(res);
  },

  async getPersonDetails(tmdbPersonId: number): Promise<MetadataPersonResponse> {
    const res = await fetch(`/api/metadata/person/${tmdbPersonId}`);
    return parseJsonResponse<MetadataPersonResponse>(res);
  },

  async getPersonFilmography(tmdbPersonId: number) {
    const res = await fetch(`/api/metadata/person/${tmdbPersonId}/filmography`);
    return parseJsonResponse<{
      tmdbPersonId: number;
      name: string;
      actingCredits: any[];
      directingCredits: any[];
      otherCrewCredits: any[];
      cached: boolean;
    }>(res);
  },

  async clearServerCache(adminToken: string | null): Promise<{ cleared: number; timestamp: string }> {
    const res = await fetch('/api/metadata/cache/clear', {
      method: 'POST',
      headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
    });
    return parseJsonResponse<{ cleared: number; timestamp: string }>(res);
  },
};
