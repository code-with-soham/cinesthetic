import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { metadataProvider } from './tmdbProvider';
import { MetadataProviderError } from './types';
import { SlidingWindowRateLimiter } from './cache';
import {
  extractImdbId,
  extractReleaseYear,
  rankMovieCandidates,
} from '../../src/utils/metadata';

const DEFAULT_RATE_LIMITER = new SlidingWindowRateLimiter(60, 60_000);
const DEFAULT_AUTH_RATE_LIMITER = new SlidingWindowRateLimiter(20, 15 * 60_000);

// In-memory admin session token registry (never persisted to plaintext files)
const activeAdminTokens = new Map<string, { email: string; expiresAt: number }>();
const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function pruneExpiredAdminTokens(): void {
  const now = Date.now();
  for (const [tok, session] of activeAdminTokens.entries()) {
    if (now > session.expiresAt) {
      activeAdminTokens.delete(tok);
    }
  }
}

function issueAdminToken(email: string): string {
  pruneExpiredAdminTokens();
  const token = crypto.randomBytes(32).toString('hex');
  activeAdminTokens.set(token, {
    email,
    expiresAt: Date.now() + ADMIN_TOKEN_TTL_MS,
  });
  return token;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

function verifyAdminRequest(req: Request): boolean {
  const token = extractBearerToken(req);
  if (!token) return false;
  const session = activeAdminTokens.get(token);
  if (!session) return false;
  if (Date.now() > session.expiresAt) {
    activeAdminTokens.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!verifyAdminRequest(req)) {
    res.status(401).json({
      code: 'UNAUTHORIZED',
      message: 'Admin authorization is required for metadata management operations.',
    });
    return;
  }
  next();
}

function makeRateLimitMiddleware(limiter: SlidingWindowRateLimiter, message: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientKey = req.ip || 'local-client';
    const verdict = limiter.check(clientKey);
    if (!verdict.allowed) {
      if (verdict.retryAfterSeconds) {
        res.setHeader('Retry-After', String(verdict.retryAfterSeconds));
      }
      res.status(429).json({
        code: 'RATE_LIMITED',
        message,
        retryAfterSeconds: verdict.retryAfterSeconds,
      });
      return;
    }
    next();
  };
}

function handleError(res: Response, err: unknown) {
  if (err instanceof MetadataProviderError) {
    if (err.retryAfterSeconds) {
      res.setHeader('Retry-After', String(err.retryAfterSeconds));
    }
    res.status(err.httpStatus).json({
      code: err.code,
      message: err.message,
      retryAfterSeconds: err.retryAfterSeconds,
    });
    return;
  }
  res.status(500).json({
    code: 'UPSTREAM_ERROR',
    message: 'Unexpected metadata service error.',
  });
}

function parsePositiveInt(raw: unknown): number | null {
  const str = String(raw ?? '').trim();
  if (!/^\d{1,10}$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export interface MetadataRouterOptions {
  rateLimiter?: SlidingWindowRateLimiter;
  authRateLimiter?: SlidingWindowRateLimiter;
}

export function createMetadataRouter(options: MetadataRouterOptions = {}): express.Router {
  const router = express.Router();
  const generalLimiter = options.rateLimiter || DEFAULT_RATE_LIMITER;
  const authLimiter = options.authRateLimiter || DEFAULT_AUTH_RATE_LIMITER;

  router.use(
    makeRateLimitMiddleware(
      generalLimiter,
      'Too many metadata requests. Please pause briefly before retrying.'
    )
  );

  /**
   * Issues an in-memory Bearer token for authorized admin metadata actions.
   * When ADMIN_PASSCODE is configured, only ADMIN_PASSCODE is accepted.
   * In production without ADMIN_PASSCODE, demo credentials are disabled unless ALLOW_DEMO_ADMIN=true.
   */
  router.post(
    '/admin-session',
    makeRateLimitMiddleware(
      authLimiter,
      'Too many admin authentication attempts. Please wait before trying again.'
    ),
    (req: Request, res: Response) => {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !email.includes('@') || !password) {
        res.status(401).json({
          code: 'UNAUTHORIZED',
          message: 'Invalid admin credentials.',
        });
        return;
      }

      const expectedPasscode = process.env.ADMIN_PASSCODE?.trim();
      const isProd = process.env.NODE_ENV === 'production';
      const allowDemoInProd = process.env.ALLOW_DEMO_ADMIN === 'true';

      let authorized = false;
      if (expectedPasscode) {
        authorized = safeEqual(password, expectedPasscode);
      } else if (!isProd || allowDemoInProd) {
        authorized = safeEqual(email, 'admin@cinestore.in') && safeEqual(password, 'admin123');
      }

      if (!authorized) {
        res.status(401).json({
          code: 'UNAUTHORIZED',
          message: 'Invalid admin credentials.',
        });
        return;
      }

      const token = issueAdminToken(email);
      res.json({ token, expiresInMs: ADMIN_TOKEN_TTL_MS });
    }
  );

  /**
   * Revokes the caller's active admin Bearer token on sign-out.
   */
  router.post('/admin-session/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      activeAdminTokens.delete(token);
    }
    res.json({ revoked: true });
  });

  /**
   * Public provider health, configuration status, attribution & commercial license notice.
   * Never exposes secrets.
   */
  router.get('/status', (_req: Request, res: Response) => {
    res.json(metadataProvider.getStatus());
  });

  /**
   * Admin TMDB movie search with validated query, optional release year, language, and page.
   */
  router.get('/search', requireAdmin, async (req: Request, res: Response) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (!q || q.length > 120) {
        throw new MetadataProviderError(
          'INVALID_INPUT',
          'Provide a movie search query between 1 and 120 characters.',
          400
        );
      }

      let year: number | undefined;
      if (req.query.year !== undefined && String(req.query.year).trim() !== '') {
        const parsedYear = parsePositiveInt(req.query.year);
        if (!parsedYear || parsedYear < 1888 || parsedYear > 2100) {
          throw new MetadataProviderError('INVALID_INPUT', 'Release year must be between 1888 and 2100.', 400);
        }
        year = parsedYear;
      }

      let language: string | undefined;
      if (typeof req.query.language === 'string' && req.query.language.trim()) {
        const cleanedLang = req.query.language.trim();
        if (!/^[a-z]{2}(-[A-Z]{2})?$/.test(cleanedLang)) {
          throw new MetadataProviderError('INVALID_INPUT', 'Language must be a valid ISO code (e.g. en-US, hi, bn).', 400);
        }
        language = cleanedLang;
      }

      const page = req.query.page ? parsePositiveInt(req.query.page) || 1 : 1;
      const response = await metadataProvider.searchMovies({
        query: q,
        year,
        language,
        page: Math.min(20, page),
      });
      res.json(response);
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * Admin intelligent multi-signal matching for an existing catalog movie.
   * Checks external TMDB ID / IMDb ID first, then searches TMDB and ranks candidates by
   * normalized title, original title, release year, and original language.
   */
  router.post('/match', requireAdmin, async (req: Request, res: Response) => {
    try {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      if (!title || title.length > 150) {
        throw new MetadataProviderError('INVALID_INPUT', 'Movie title is required for matching.', 400);
      }

      const originalTitle =
        typeof req.body?.originalTitle === 'string' ? req.body.originalTitle.trim() : undefined;
      const releaseDate =
        typeof req.body?.releaseDate === 'string' ? req.body.releaseDate.trim() : undefined;
      const releaseYear =
        typeof req.body?.releaseYear === 'number'
          ? req.body.releaseYear
          : extractReleaseYear(releaseDate);
      const originalLanguage =
        typeof req.body?.originalLanguage === 'string' ? req.body.originalLanguage.trim() : undefined;
      const language = Array.isArray(req.body?.language)
        ? req.body.language.filter((l: unknown): l is string => typeof l === 'string')
        : undefined;
      const imdbId = extractImdbId(req.body?.imdbId || req.body?.imdbUrl);
      const tmdbId = parsePositiveInt(req.body?.tmdbId) || undefined;

      // 1. If explicit TMDB ID exists, verify directly
      if (tmdbId) {
        const details = await metadataProvider.getMovieDetails(tmdbId, { castLimit: 10 });
        const exactCandidate = {
          tmdbId: details.movie.tmdbId,
          title: details.movie.title || title,
          originalTitle: details.movie.originalTitle,
          releaseDate: details.movie.releaseDate,
          releaseYear: details.movie.releaseYear,
          originalLanguage: details.movie.originalLanguage,
          overview: details.movie.overview,
          poster: details.movie.poster,
          backdrop: details.movie.backdrop,
          voteAverage: details.movie.tmdbRating?.score,
          voteCount: details.movie.tmdbRating?.voteCount,
          imdbId: details.movie.imdbId,
        };
        const match = rankMovieCandidates(
          { title, originalTitle, releaseDate, releaseYear, originalLanguage, language, tmdbId, imdbId },
          [exactCandidate]
        );
        res.json(match);
        return;
      }

      // 2. If IMDb ID exists, resolve via TMDB /find endpoint first
      if (imdbId) {
        const found = await metadataProvider.findByImdbId(imdbId);
        if (found) {
          const match = rankMovieCandidates(
            { title, originalTitle, releaseDate, releaseYear, originalLanguage, language, imdbId },
            [found]
          );
          res.json(match);
          return;
        }
      }

      // 3. Multi-signal search (title + year first, broadening to title-only if empty)
      let searchRes = await metadataProvider.searchMovies({
        query: title,
        year: releaseYear,
        page: 1,
      });

      if (searchRes.results.length === 0 && releaseYear) {
        searchRes = await metadataProvider.searchMovies({
          query: title,
          page: 1,
        });
      }

      const match = rankMovieCandidates(
        { title, originalTitle, releaseDate, releaseYear, originalLanguage, language, imdbId },
        searchRes.results
      );
      res.json(match);
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * Retrieve complete normalized TMDB movie metadata (details, credits, images, videos, keywords, recommendations).
   */
  router.get('/movie/:tmdbId', async (req: Request, res: Response) => {
    try {
      const tmdbId = parsePositiveInt(req.params.tmdbId);
      if (!tmdbId) {
        throw new MetadataProviderError('INVALID_INPUT', 'tmdbId must be a positive integer.', 400);
      }

      const castPage = parsePositiveInt(req.query.castPage) || 1;
      const castLimit = parsePositiveInt(req.query.castLimit) || 40;
      const payload = await metadataProvider.getMovieDetails(tmdbId, {
        castPage,
        castLimit: Math.min(100, castLimit),
      });
      res.json(payload);
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * Retrieve normalized TMDB cast & crew credits for a movie.
   */
  router.get('/movie/:tmdbId/credits', async (req: Request, res: Response) => {
    try {
      const tmdbId = parsePositiveInt(req.params.tmdbId);
      if (!tmdbId) {
        throw new MetadataProviderError('INVALID_INPUT', 'tmdbId must be a positive integer.', 400);
      }
      res.json(await metadataProvider.getMovieCredits(tmdbId));
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * Retrieve normalized TMDB poster, backdrop, and gallery image assets for a movie.
   */
  router.get('/movie/:tmdbId/images', async (req: Request, res: Response) => {
    try {
      const tmdbId = parsePositiveInt(req.params.tmdbId);
      if (!tmdbId) {
        throw new MetadataProviderError('INVALID_INPUT', 'tmdbId must be a positive integer.', 400);
      }
      res.json(await metadataProvider.getMovieImages(tmdbId));
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * Retrieve normalized TMDB official trailers, teasers, and videos for a movie.
   */
  router.get('/movie/:tmdbId/videos', async (req: Request, res: Response) => {
    try {
      const tmdbId = parsePositiveInt(req.params.tmdbId);
      if (!tmdbId) {
        throw new MetadataProviderError('INVALID_INPUT', 'tmdbId must be a positive integer.', 400);
      }
      res.json(await metadataProvider.getMovieVideos(tmdbId));
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * Retrieve normalized actor/crew person profile and deduplicated filmography from TMDB.
   */
  router.get('/person/:tmdbPersonId', async (req: Request, res: Response) => {
    try {
      const tmdbPersonId = parsePositiveInt(req.params.tmdbPersonId);
      if (!tmdbPersonId) {
        throw new MetadataProviderError('INVALID_INPUT', 'tmdbPersonId must be a positive integer.', 400);
      }
      const payload = await metadataProvider.getPersonDetails(tmdbPersonId);
      res.json(payload);
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * Retrieve normalized actor/crew filmography credits (acting, directing, crew) from TMDB.
   */
  router.get('/person/:tmdbPersonId/filmography', async (req: Request, res: Response) => {
    try {
      const tmdbPersonId = parsePositiveInt(req.params.tmdbPersonId);
      if (!tmdbPersonId) {
        throw new MetadataProviderError('INVALID_INPUT', 'tmdbPersonId must be a positive integer.', 400);
      }
      res.json(await metadataProvider.getPersonFilmography(tmdbPersonId));
    } catch (err) {
      handleError(res, err);
    }
  });

  /**
   * Admin cache reset so admins can force fresh TMDB metadata retrieval on demand.
   */
  router.post('/cache/clear', requireAdmin, (_req: Request, res: Response) => {
    const cleared = metadataProvider.clearCache();
    res.json({ cleared, timestamp: new Date().toISOString() });
  });

  return router;
}
