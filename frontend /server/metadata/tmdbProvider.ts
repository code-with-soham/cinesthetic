import {
  MovieMetadataProvider,
  MetadataProviderError,
  ProviderStatusInfo,
  ProviderSearchResponse,
  ProviderMovieResponse,
  ProviderPersonResponse,
  ProviderMovieCreditsResponse,
  ProviderMovieImagesResponse,
  ProviderMovieVideosResponse,
  ProviderPersonFilmographyResponse,
} from './types';
import { BoundedTtlCache } from './cache';
import {
  SearchMatchCandidate,
  MovieEnrichmentPayload,
  extractReleaseYear,
  isoToLanguageName,
  slugifyPersonId,
  deduplicateCast,
  deduplicateCrew,
} from '../../src/utils/metadata';
import {
  CastMember,
  CrewMember,
  MovieImageAsset,
  MovieVideo,
  PersonCreditItem,
  PersonProfile,
} from '../../src/types';

const TMDB_API_ORIGIN = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';
const TMDB_ATTRIBUTION =
  'This product uses the TMDB API but is not endorsed or certified by TMDB.';
const TMDB_COMMERCIAL_NOTE =
  'TMDB API access for commercial platforms requires a commercial license with TMDB. Images and metadata are cached short-term and attributed to TMDB.';

const SEARCH_TTL_MS = 15 * 60 * 1000; // 15 minutes
const DETAILS_TTL_MS = 60 * 60 * 1000; // 60 minutes
const PERSON_TTL_MS = 60 * 60 * 1000; // 60 minutes

const SAFE_TMDB_IMAGE_PATH = /^\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i;
const SAFE_YOUTUBE_KEY = /^[a-zA-Z0-9_-]{6,20}$/;

export function buildTmdbImageUrl(
  filePath?: string | null,
  size: 'w185' | 'w342' | 'w500' | 'w780' | 'w1280' | 'h632' = 'w500'
): string | undefined {
  if (!filePath || !SAFE_TMDB_IMAGE_PATH.test(filePath)) return undefined;
  return `${TMDB_IMAGE_BASE}/${size}${filePath}`;
}

function extractCertification(releaseDatesPayload: any): string | undefined {
  const results = releaseDatesPayload?.results;
  if (!Array.isArray(results)) return undefined;

  const pickForCountry = (isoCountry: string): string | undefined => {
    const entry = results.find((r: any) => r?.iso_3166_1 === isoCountry);
    if (!entry || !Array.isArray(entry.release_dates)) return undefined;
    const withCert = entry.release_dates.find(
      (rd: any) => typeof rd?.certification === 'string' && rd.certification.trim().length > 0
    );
    return withCert?.certification?.trim();
  };

  return pickForCountry('IN') || pickForCountry('US') || pickForCountry('GB');
}

function normalizeTmdbVideos(videosPayload: any): MovieVideo[] {
  const results = videosPayload?.results;
  if (!Array.isArray(results)) return [];

  const priority: Record<string, number> = {
    Trailer: 1,
    Teaser: 2,
    Clip: 3,
    Featurette: 4,
    'Behind the Scenes': 5,
  };

  return results
    .filter(
      (v: any) =>
        v?.site === 'YouTube' &&
        typeof v?.key === 'string' &&
        SAFE_YOUTUBE_KEY.test(v.key)
    )
    .map(
      (v: any): MovieVideo => ({
        id: String(v.id || v.key),
        key: v.key,
        name: String(v.name || 'Official Video'),
        site: 'YouTube',
        type: String(v.type || 'Trailer'),
        official: Boolean(v.official),
        publishedAt: typeof v.published_at === 'string' ? v.published_at : undefined,
        url: `https://www.youtube.com/watch?v=${v.key}`,
      })
    )
    .sort((a, b) => {
      if (a.official !== b.official) return a.official ? -1 : 1;
      const pA = priority[a.type] ?? 9;
      const pB = priority[b.type] ?? 9;
      return pA - pB;
    })
    .slice(0, 8);
}

function normalizeTmdbGallery(imagesPayload: any): MovieImageAsset[] {
  const assets: MovieImageAsset[] = [];
  const backdrops = Array.isArray(imagesPayload?.backdrops) ? imagesPayload.backdrops.slice(0, 8) : [];
  const posters = Array.isArray(imagesPayload?.posters) ? imagesPayload.posters.slice(0, 4) : [];

  for (const img of backdrops) {
    const url = buildTmdbImageUrl(img?.file_path, 'w1280');
    const thumb = buildTmdbImageUrl(img?.file_path, 'w780');
    if (url && thumb) {
      assets.push({
        url,
        thumbnailUrl: thumb,
        aspectRatio: typeof img.aspect_ratio === 'number' ? img.aspect_ratio : undefined,
        width: typeof img.width === 'number' ? img.width : undefined,
        height: typeof img.height === 'number' ? img.height : undefined,
        language: img.iso_639_1 ?? null,
        kind: 'backdrop',
      });
    }
  }

  for (const img of posters) {
    const url = buildTmdbImageUrl(img?.file_path, 'w500');
    const thumb = buildTmdbImageUrl(img?.file_path, 'w342');
    if (url && thumb) {
      assets.push({
        url,
        thumbnailUrl: thumb,
        aspectRatio: typeof img.aspect_ratio === 'number' ? img.aspect_ratio : undefined,
        width: typeof img.width === 'number' ? img.width : undefined,
        height: typeof img.height === 'number' ? img.height : undefined,
        language: img.iso_639_1 ?? null,
        kind: 'poster',
      });
    }
  }

  return assets;
}

export function normalizeTmdbMoviePayload(raw: any): MovieEnrichmentPayload {
  const retrievedAt = new Date().toISOString();
  const rawCast = Array.isArray(raw?.credits?.cast) ? raw.credits.cast : [];
  const rawCrew = Array.isArray(raw?.credits?.crew) ? raw.credits.crew : [];

  const cast: CastMember[] = deduplicateCast(
    rawCast.map((member: any, idx: number): CastMember => ({
      id: slugifyPersonId(String(member?.name || 'Unknown'), typeof member?.id === 'number' ? member.id : undefined),
      tmdbPersonId: typeof member?.id === 'number' ? member.id : undefined,
      name: String(member?.name || '').trim(),
      role: String(member?.character || 'Cast').trim(),
      avatar: buildTmdbImageUrl(member?.profile_path, 'w185') || '',
      order: typeof member?.order === 'number' ? member.order : idx,
      knownForDepartment: typeof member?.known_for_department === 'string' ? member.known_for_department : 'Acting',
    })).filter((c: CastMember) => c.name.length > 0)
  );

  const crew: CrewMember[] = deduplicateCrew(
    rawCrew.map((member: any): CrewMember => ({
      id: slugifyPersonId(String(member?.name || 'Unknown'), typeof member?.id === 'number' ? member.id : undefined),
      tmdbPersonId: typeof member?.id === 'number' ? member.id : undefined,
      name: String(member?.name || '').trim(),
      job: String(member?.job || 'Crew').trim(),
      department: String(member?.department || 'Production').trim(),
      avatar: buildTmdbImageUrl(member?.profile_path, 'w185'),
    })).filter((c: CrewMember) => c.name.length > 0)
  );

  const directors = crew.filter((c) => c.job.toLowerCase() === 'director').map((c) => c.name);
  const videos = normalizeTmdbVideos(raw?.videos);
  const primaryTrailer = videos.find((v) => v.type === 'Trailer') || videos[0];

  const spokenLanguages: string[] = Array.isArray(raw?.spoken_languages)
    ? raw.spoken_languages
        .map((l: any) => String(l?.english_name || l?.name || '').trim())
        .filter(Boolean)
    : [];
  const originalLangName = isoToLanguageName(raw?.original_language);
  const combinedLanguages = Array.from(
    new Set([originalLangName, ...spokenLanguages].filter((l): l is string => Boolean(l)))
  );

  const genres: string[] = Array.isArray(raw?.genres)
    ? raw.genres.map((g: any) => String(g?.name || '').trim()).filter(Boolean)
    : [];

  const productionCountries: string[] = Array.isArray(raw?.production_countries)
    ? raw.production_countries.map((c: any) => String(c?.name || '').trim()).filter(Boolean)
    : [];

  const productionCompanies: string[] = Array.isArray(raw?.production_companies)
    ? raw.production_companies.map((c: any) => String(c?.name || '').trim()).filter(Boolean)
    : [];

  const rawKeywords = Array.isArray(raw?.keywords?.keywords) ? raw.keywords.keywords : [];
  const keywords: string[] = rawKeywords
    .map((k: any) => String(k?.name || '').trim())
    .filter(Boolean)
    .slice(0, 14);

  const imdbId =
    typeof raw?.external_ids?.imdb_id === 'string' && /^tt\d{5,12}$/i.test(raw.external_ids.imdb_id)
      ? raw.external_ids.imdb_id.toLowerCase()
      : typeof raw?.imdb_id === 'string' && /^tt\d{5,12}$/i.test(raw.imdb_id)
      ? raw.imdb_id.toLowerCase()
      : undefined;

  const hasValidTmdbRating =
    typeof raw?.vote_average === 'number' &&
    Number.isFinite(raw.vote_average) &&
    raw.vote_average > 0 &&
    typeof raw?.vote_count === 'number' &&
    raw.vote_count > 0;

  const relatedTmdbIds: number[] = Array.isArray(raw?.recommendations?.results)
    ? raw.recommendations.results
        .map((r: any) => r?.id)
        .filter((id: unknown): id is number => typeof id === 'number' && Number.isInteger(id))
        .slice(0, 12)
    : [];

  return {
    provider: 'tmdb',
    providerName: 'TMDB (The Movie Database)',
    attributionText: TMDB_ATTRIBUTION,
    imageSource: 'https://image.tmdb.org',
    tmdbId: Number(raw.id),
    imdbId,
    imdbUrl: imdbId ? `https://www.imdb.com/title/${imdbId}/` : undefined,
    title: typeof raw?.title === 'string' ? raw.title.trim() : undefined,
    originalTitle: typeof raw?.original_title === 'string' ? raw.original_title.trim() : undefined,
    tagline: typeof raw?.tagline === 'string' && raw.tagline.trim() ? raw.tagline.trim() : undefined,
    overview: typeof raw?.overview === 'string' && raw.overview.trim() ? raw.overview.trim() : undefined,
    releaseDate: typeof raw?.release_date === 'string' && raw.release_date.trim() ? raw.release_date.trim() : undefined,
    releaseYear: extractReleaseYear(raw?.release_date),
    runtimeMinutes: typeof raw?.runtime === 'number' && raw.runtime > 0 ? raw.runtime : undefined,
    status: typeof raw?.status === 'string' ? raw.status : undefined,
    originalLanguage: typeof raw?.original_language === 'string' ? raw.original_language : undefined,
    languages: combinedLanguages.length > 0 ? combinedLanguages : undefined,
    genres: genres.length > 0 ? genres : undefined,
    productionCountries: productionCountries.length > 0 ? productionCountries : undefined,
    productionCompanies: productionCompanies.length > 0 ? productionCompanies : undefined,
    keywords: keywords.length > 0 ? keywords : undefined,
    certification: extractCertification(raw?.release_dates),
    poster: buildTmdbImageUrl(raw?.poster_path, 'w500'),
    backdrop: buildTmdbImageUrl(raw?.backdrop_path, 'w1280'),
    galleryImages: normalizeTmdbGallery(raw?.images),
    cast,
    crew,
    director: directors.length > 0 ? directors.join(', ') : undefined,
    videos,
    trailerUrl: primaryTrailer?.url,
    tmdbRating: hasValidTmdbRating
      ? {
          source: 'tmdb',
          label: 'TMDB Rating',
          score: Math.round(raw.vote_average * 10) / 10,
          scale: 10,
          voteCount: Math.floor(raw.vote_count),
          retrievedAt,
          attribution: TMDB_ATTRIBUTION,
        }
      : null,
    relatedTmdbIds,
    retrievedAt,
  };
}

export function normalizeTmdbPersonPayload(raw: any): PersonProfile {
  const retrievedAt = new Date().toISOString();
  const tmdbPersonId = Number(raw.id);
  const name = String(raw?.name || 'Unknown Person').trim();

  const rawCast = Array.isArray(raw?.combined_credits?.cast) ? raw.combined_credits.cast : [];
  const rawCrew = Array.isArray(raw?.combined_credits?.crew) ? raw.combined_credits.crew : [];

  const actingCredits: PersonCreditItem[] = [];
  const directingCredits: PersonCreditItem[] = [];
  const otherCrewCredits: PersonCreditItem[] = [];
  const seen = new Set<string>();

  for (const item of rawCast) {
    if (item?.media_type && item.media_type !== 'movie') continue;
    const title = String(item?.title || item?.name || '').trim();
    if (!title) continue;
    const key = `act:${item.id}:${String(item.character || '')}`;
    if (seen.has(key)) continue;
    seen.add(key);

    actingCredits.push({
      tmdbMovieId: typeof item.id === 'number' ? item.id : undefined,
      title,
      originalTitle: typeof item.original_title === 'string' ? item.original_title : undefined,
      releaseYear: extractReleaseYear(item.release_date),
      role: String(item.character || 'Cast').trim() || 'Cast',
      department: 'Acting',
      poster: buildTmdbImageUrl(item.poster_path, 'w342'),
      mediaType: 'movie',
    });
  }

  for (const item of rawCrew) {
    if (item?.media_type && item.media_type !== 'movie') continue;
    const title = String(item?.title || item?.name || '').trim();
    if (!title) continue;
    const job = String(item?.job || 'Crew').trim();
    const isDirector = job.toLowerCase() === 'director' || item?.department === 'Directing';
    const key = `crew:${item.id}:${job.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const credit: PersonCreditItem = {
      tmdbMovieId: typeof item.id === 'number' ? item.id : undefined,
      title,
      originalTitle: typeof item.original_title === 'string' ? item.original_title : undefined,
      releaseYear: extractReleaseYear(item.release_date),
      role: job,
      department: isDirector ? 'Directing' : 'Crew',
      poster: buildTmdbImageUrl(item.poster_path, 'w342'),
      mediaType: 'movie',
    };

    if (isDirector) directingCredits.push(credit);
    else otherCrewCredits.push(credit);
  }

  const sortDesc = (a: PersonCreditItem, b: PersonCreditItem) =>
    (b.releaseYear || 0) - (a.releaseYear || 0);

  return {
    id: slugifyPersonId(name, tmdbPersonId),
    tmdbPersonId,
    name,
    avatar: buildTmdbImageUrl(raw?.profile_path, 'h632'),
    biography: typeof raw?.biography === 'string' && raw.biography.trim() ? raw.biography.trim() : undefined,
    birthday: typeof raw?.birthday === 'string' ? raw.birthday : undefined,
    deathday: typeof raw?.deathday === 'string' ? raw.deathday : undefined,
    placeOfBirth: typeof raw?.place_of_birth === 'string' ? raw.place_of_birth : undefined,
    knownForDepartment: typeof raw?.known_for_department === 'string' ? raw.known_for_department : undefined,
    alsoKnownAs: Array.isArray(raw?.also_known_as) ? raw.also_known_as.slice(0, 5) : undefined,
    actingCredits: actingCredits.sort(sortDesc).slice(0, 36),
    directingCredits: directingCredits.sort(sortDesc).slice(0, 24),
    otherCrewCredits: otherCrewCredits.sort(sortDesc).slice(0, 24),
    source: 'tmdb',
    lastFetchedAt: retrievedAt,
  };
}

export class TmdbMetadataProvider implements MovieMetadataProvider {
  public readonly id = 'tmdb' as const;
  public readonly name = 'TMDB (The Movie Database)';
  private readonly cache = new BoundedTtlCache<any>(250);

  private getCredentials(): { accessToken?: string; apiKey?: string } {
    const accessToken = process.env.TMDB_ACCESS_TOKEN?.trim() || undefined;
    const apiKey = process.env.TMDB_API_KEY?.trim() || undefined;
    return { accessToken, apiKey };
  }

  isConfigured(): boolean {
    const { accessToken, apiKey } = this.getCredentials();
    return Boolean(accessToken || apiKey);
  }

  getStatus(): ProviderStatusInfo {
    const { accessToken, apiKey } = this.getCredentials();
    return {
      provider: this.id,
      providerName: this.name,
      configured: Boolean(accessToken || apiKey),
      authMode: accessToken ? 'access_token' : apiKey ? 'api_key' : 'none',
      attributionText: TMDB_ATTRIBUTION,
      commercialLicenseNote: TMDB_COMMERCIAL_NOTE,
      cacheTtlMinutes: {
        search: Math.round(SEARCH_TTL_MS / 60000),
        details: Math.round(DETAILS_TTL_MS / 60000),
        person: Math.round(PERSON_TTL_MS / 60000),
      },
      cacheEntries: this.cache.size(),
    };
  }

  clearCache(): number {
    return this.cache.clear();
  }

  private async requestTmdb<T>(
    endpointPath: string,
    queryParams: Record<string, string | number | undefined> = {},
    attempt: number = 1
  ): Promise<T> {
    const { accessToken, apiKey } = this.getCredentials();
    if (!accessToken && !apiKey) {
      throw new MetadataProviderError(
        'PROVIDER_NOT_CONFIGURED',
        'TMDB API credentials are not configured on the server. Add TMDB_ACCESS_TOKEN or TMDB_API_KEY in Settings -> Secrets to enable live synchronization.',
        503
      );
    }

    // Strict allowlisted origin & path construction (zero user-controlled hosts)
    const url = new URL(`${TMDB_API_ORIGIN}${endpointPath}`);
    for (const [k, v] of Object.entries(queryParams)) {
      if (v !== undefined && v !== '') {
        url.searchParams.set(k, String(v));
      }
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    } else if (apiKey) {
      url.searchParams.set('api_key', apiKey);
    }

    let response: Response;
    try {
      response = await fetch(url.toString(), {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(10_000),
      });
    } catch (err) {
      throw new MetadataProviderError(
        'UPSTREAM_ERROR',
        'Unable to reach TMDB API right now. Please retry shortly.',
        502
      );
    }

    if (response.status === 429) {
      const retryAfterHeader = Number(response.headers.get('Retry-After') || '2');
      const retryAfterSeconds = Number.isFinite(retryAfterHeader) ? Math.max(1, retryAfterHeader) : 2;
      if (attempt < 2 && retryAfterSeconds <= 2) {
        await new Promise((resolve) => setTimeout(resolve, retryAfterSeconds * 1000));
        return this.requestTmdb<T>(endpointPath, queryParams, attempt + 1);
      }
      throw new MetadataProviderError(
        'RATE_LIMITED',
        `TMDB rate limit reached. Retry after ${retryAfterSeconds}s.`,
        429,
        retryAfterSeconds
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw new MetadataProviderError(
        'UNAUTHORIZED',
        'TMDB rejected the server credentials. Verify TMDB_ACCESS_TOKEN or TMDB_API_KEY in server Secrets.',
        502
      );
    }

    if (response.status === 404) {
      throw new MetadataProviderError(
        'NOT_FOUND',
        'Requested record was not found on TMDB.',
        404
      );
    }

    if (!response.ok) {
      throw new MetadataProviderError(
        'UPSTREAM_ERROR',
        `TMDB API returned HTTP ${response.status}.`,
        502
      );
    }

    return (await response.json()) as T;
  }

  async searchMovies(params: {
    query: string;
    year?: number;
    language?: string;
    page?: number;
  }): Promise<ProviderSearchResponse> {
    const query = params.query.trim();
    const page = Math.max(1, Math.min(20, params.page || 1));
    const cacheKey = `search:${query.toLowerCase()}:${params.year || ''}:${params.language || ''}:${page}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const raw = await this.requestTmdb<any>('/search/movie', {
      query,
      include_adult: 'false',
      year: params.year,
      language: params.language || 'en-US',
      page,
    });

    const results: SearchMatchCandidate[] = Array.isArray(raw?.results)
      ? raw.results.map(
          (item: any): SearchMatchCandidate => ({
            tmdbId: Number(item.id),
            title: String(item.title || '').trim(),
            originalTitle: typeof item.original_title === 'string' ? item.original_title : undefined,
            releaseDate: typeof item.release_date === 'string' ? item.release_date : undefined,
            releaseYear: extractReleaseYear(item.release_date),
            originalLanguage: typeof item.original_language === 'string' ? item.original_language : undefined,
            overview: typeof item.overview === 'string' ? item.overview : undefined,
            poster: buildTmdbImageUrl(item.poster_path, 'w342'),
            backdrop: buildTmdbImageUrl(item.backdrop_path, 'w780'),
            voteAverage: typeof item.vote_average === 'number' ? Math.round(item.vote_average * 10) / 10 : undefined,
            voteCount: typeof item.vote_count === 'number' ? item.vote_count : undefined,
            popularity: typeof item.popularity === 'number' ? item.popularity : undefined,
          })
        )
      : [];

    const payload: ProviderSearchResponse = {
      query,
      page: Number(raw?.page || page),
      totalPages: Number(raw?.total_pages || 1),
      totalResults: Number(raw?.total_results || results.length),
      results,
      cached: false,
    };

    this.cache.set(cacheKey, payload, SEARCH_TTL_MS);
    return payload;
  }

  async findByImdbId(imdbId: string): Promise<SearchMatchCandidate | null> {
    const cleanId = imdbId.trim().toLowerCase();
    const cacheKey = `find:${cleanId}`;
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) {
      return cached;
    }

    const raw = await this.requestTmdb<any>(`/find/${encodeURIComponent(cleanId)}`, {
      external_source: 'imdb_id',
    });

    const first = Array.isArray(raw?.movie_results) ? raw.movie_results[0] : null;
    if (!first) {
      this.cache.set(cacheKey, null, SEARCH_TTL_MS);
      return null;
    }

    const candidate: SearchMatchCandidate = {
      tmdbId: Number(first.id),
      title: String(first.title || '').trim(),
      originalTitle: typeof first.original_title === 'string' ? first.original_title : undefined,
      releaseDate: typeof first.release_date === 'string' ? first.release_date : undefined,
      releaseYear: extractReleaseYear(first.release_date),
      originalLanguage: typeof first.original_language === 'string' ? first.original_language : undefined,
      overview: typeof first.overview === 'string' ? first.overview : undefined,
      poster: buildTmdbImageUrl(first.poster_path, 'w342'),
      backdrop: buildTmdbImageUrl(first.backdrop_path, 'w780'),
      voteAverage: typeof first.vote_average === 'number' ? Math.round(first.vote_average * 10) / 10 : undefined,
      voteCount: typeof first.vote_count === 'number' ? first.vote_count : undefined,
      popularity: typeof first.popularity === 'number' ? first.popularity : undefined,
      imdbId: cleanId,
    };

    this.cache.set(cacheKey, candidate, DETAILS_TTL_MS);
    return candidate;
  }

  async getMovieDetails(
    externalMovieId: number,
    options?: { castPage?: number; castLimit?: number }
  ): Promise<ProviderMovieResponse> {
    const cacheKey = `movie:${externalMovieId}`;
    let normalized: MovieEnrichmentPayload | undefined = this.cache.get(cacheKey);
    let wasCached = true;

    if (!normalized) {
      wasCached = false;
      const raw = await this.requestTmdb<any>(`/movie/${externalMovieId}`, {
        append_to_response: 'credits,images,videos,keywords,release_dates,external_ids,recommendations',
        include_image_language: 'en,hi,bn,ko,ta,te,ml,null',
      });
      normalized = normalizeTmdbMoviePayload(raw);
      this.cache.set(cacheKey, normalized, DETAILS_TTL_MS);
    }

    const fullCast = normalized.cast || [];
    const castPage = Math.max(1, options?.castPage || 1);
    const castLimit = Math.max(1, Math.min(100, options?.castLimit || 40));
    const slicedCast = fullCast.slice(0, castPage * castLimit);

    return {
      movie: {
        ...normalized,
        cast: slicedCast,
      },
      castPagination: {
        page: castPage,
        limit: castLimit,
        totalCast: fullCast.length,
        hasMore: slicedCast.length < fullCast.length,
      },
      cached: wasCached,
    };
  }

  async getMovieCredits(externalMovieId: number): Promise<ProviderMovieCreditsResponse> {
    const detailsCached: MovieEnrichmentPayload | undefined = this.cache.get(`movie:${externalMovieId}`);
    if (detailsCached) {
      return {
        tmdbId: externalMovieId,
        cast: detailsCached.cast || [],
        crew: detailsCached.crew || [],
        cached: true,
      };
    }

    const cacheKey = `movie-credits:${externalMovieId}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const raw = await this.requestTmdb<any>(`/movie/${externalMovieId}/credits`);
    const normalized = normalizeTmdbMoviePayload({ id: externalMovieId, credits: raw });
    const response: ProviderMovieCreditsResponse = {
      tmdbId: externalMovieId,
      cast: normalized.cast || [],
      crew: normalized.crew || [],
      cached: false,
    };
    this.cache.set(cacheKey, response, DETAILS_TTL_MS);
    return response;
  }

  async getMovieImages(externalMovieId: number): Promise<ProviderMovieImagesResponse> {
    const detailsCached: MovieEnrichmentPayload | undefined = this.cache.get(`movie:${externalMovieId}`);
    if (detailsCached) {
      return {
        tmdbId: externalMovieId,
        poster: detailsCached.poster,
        backdrop: detailsCached.backdrop,
        galleryImages: detailsCached.galleryImages || [],
        cached: true,
      };
    }

    const cacheKey = `movie-images:${externalMovieId}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const raw = await this.requestTmdb<any>(`/movie/${externalMovieId}/images`, {
      include_image_language: 'en,hi,bn,ko,ta,te,ml,null',
    });
    const galleryImages = normalizeTmdbGallery(raw);
    const response: ProviderMovieImagesResponse = {
      tmdbId: externalMovieId,
      poster: galleryImages.find((img) => img.kind === 'poster')?.url,
      backdrop: galleryImages.find((img) => img.kind === 'backdrop')?.url,
      galleryImages,
      cached: false,
    };
    this.cache.set(cacheKey, response, DETAILS_TTL_MS);
    return response;
  }

  async getMovieVideos(externalMovieId: number): Promise<ProviderMovieVideosResponse> {
    const detailsCached: MovieEnrichmentPayload | undefined = this.cache.get(`movie:${externalMovieId}`);
    if (detailsCached) {
      return {
        tmdbId: externalMovieId,
        videos: detailsCached.videos || [],
        cached: true,
      };
    }

    const cacheKey = `movie-videos:${externalMovieId}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const raw = await this.requestTmdb<any>(`/movie/${externalMovieId}/videos`);
    const response: ProviderMovieVideosResponse = {
      tmdbId: externalMovieId,
      videos: normalizeTmdbVideos(raw),
      cached: false,
    };
    this.cache.set(cacheKey, response, DETAILS_TTL_MS);
    return response;
  }

  async getPersonDetails(externalPersonId: number): Promise<ProviderPersonResponse> {
    const cacheKey = `person:${externalPersonId}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return { person: cached, cached: true };
    }

    const raw = await this.requestTmdb<any>(`/person/${externalPersonId}`, {
      append_to_response: 'combined_credits,external_ids',
    });

    const person = normalizeTmdbPersonPayload(raw);
    this.cache.set(cacheKey, person, PERSON_TTL_MS);
    return { person, cached: false };
  }

  async getPersonFilmography(externalPersonId: number): Promise<ProviderPersonFilmographyResponse> {
    const { person, cached } = await this.getPersonDetails(externalPersonId);
    return {
      tmdbPersonId: externalPersonId,
      name: person.name,
      actingCredits: person.actingCredits,
      directingCredits: person.directingCredits,
      otherCrewCredits: person.otherCrewCredits,
      cached,
    };
  }
}

export const metadataProvider: MovieMetadataProvider = new TmdbMetadataProvider();
