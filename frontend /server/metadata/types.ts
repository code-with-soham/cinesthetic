import {
  SearchMatchCandidate,
  MovieEnrichmentPayload,
} from '../../src/utils/metadata';
import {
  CastMember,
  CrewMember,
  MovieImageAsset,
  MovieVideo,
  PersonCreditItem,
  PersonProfile,
} from '../../src/types';

export type MetadataErrorCode =
  | 'PROVIDER_NOT_CONFIGURED'
  | 'INVALID_INPUT'
  | 'RATE_LIMITED'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'UPSTREAM_ERROR';

export class MetadataProviderError extends Error {
  public readonly code: MetadataErrorCode;
  public readonly httpStatus: number;
  public readonly retryAfterSeconds?: number;

  constructor(
    code: MetadataErrorCode,
    message: string,
    httpStatus: number,
    retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'MetadataProviderError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export interface ProviderStatusInfo {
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

export interface ProviderSearchResponse {
  query: string;
  page: number;
  totalPages: number;
  totalResults: number;
  results: SearchMatchCandidate[];
  cached: boolean;
}

export interface ProviderMovieResponse {
  movie: MovieEnrichmentPayload;
  castPagination: {
    page: number;
    limit: number;
    totalCast: number;
    hasMore: boolean;
  };
  cached: boolean;
}

export interface ProviderPersonResponse {
  person: PersonProfile;
  cached: boolean;
}

export interface ProviderMovieCreditsResponse {
  tmdbId: number;
  cast: CastMember[];
  crew: CrewMember[];
  cached: boolean;
}

export interface ProviderMovieImagesResponse {
  tmdbId: number;
  poster?: string;
  backdrop?: string;
  galleryImages: MovieImageAsset[];
  cached: boolean;
}

export interface ProviderMovieVideosResponse {
  tmdbId: number;
  videos: MovieVideo[];
  cached: boolean;
}

export interface ProviderPersonFilmographyResponse {
  tmdbPersonId: number;
  name: string;
  actingCredits: PersonCreditItem[];
  directingCredits: PersonCreditItem[];
  otherCrewCredits: PersonCreditItem[];
  cached: boolean;
}

/**
 * Provider-agnostic interface so CINESTHETIC can switch or add licensed metadata
 * providers (e.g., TMDB, licensed IMDb via AWS Data Exchange, Gracenote) without
 * rewriting API routes or frontend UI components.
 */
export interface MovieMetadataProvider {
  readonly id: 'tmdb';
  readonly name: string;
  getStatus(): ProviderStatusInfo;
  isConfigured(): boolean;
  searchMovies(params: {
    query: string;
    year?: number;
    language?: string;
    page?: number;
  }): Promise<ProviderSearchResponse>;
  findByImdbId(imdbId: string): Promise<SearchMatchCandidate | null>;
  getMovieDetails(
    externalMovieId: number,
    options?: { castPage?: number; castLimit?: number }
  ): Promise<ProviderMovieResponse>;
  getMovieCredits(externalMovieId: number): Promise<ProviderMovieCreditsResponse>;
  getMovieImages(externalMovieId: number): Promise<ProviderMovieImagesResponse>;
  getMovieVideos(externalMovieId: number): Promise<ProviderMovieVideosResponse>;
  getPersonDetails(externalPersonId: number): Promise<ProviderPersonResponse>;
  getPersonFilmography(externalPersonId: number): Promise<ProviderPersonFilmographyResponse>;
  clearCache(): number;
}
