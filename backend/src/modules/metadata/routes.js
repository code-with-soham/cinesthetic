import express from "express";
import { metadataProvider } from "./tmdbProvider.js";
import { MetadataProviderError, SlidingWindowRateLimiter } from "./cache.js";
import {
  extractImdbId,
  extractReleaseYear,
  rankMovieCandidates,
} from "./metadataUtils.js";
import { requireAdmin } from "../../middleware/auth.middleware.js";

const DEFAULT_RATE_LIMITER = new SlidingWindowRateLimiter(60, 60_000);

function makeRateLimitMiddleware(limiter, message) {
  return (req, res, next) => {
    const clientKey = req.ip || "local-client";
    const verdict = limiter.check(clientKey);
    if (!verdict.allowed) {
      if (verdict.retryAfterSeconds) {
        res.setHeader("Retry-After", String(verdict.retryAfterSeconds));
      }
      return res.status(429).json({
        code: "RATE_LIMITED",
        message,
        retryAfterSeconds: verdict.retryAfterSeconds,
      });
    }
    next();
  };
}

function handleMetadataError(res, err) {
  if (err instanceof MetadataProviderError) {
    if (err.retryAfterSeconds) {
      res.setHeader("Retry-After", String(err.retryAfterSeconds));
    }
    return res.status(err.httpStatus).json({
      code: err.code,
      message: err.message,
      retryAfterSeconds: err.retryAfterSeconds,
    });
  }
  return res.status(500).json({
    code: "UPSTREAM_ERROR",
    message: "Unexpected metadata service error.",
  });
}

function parsePositiveInt(raw) {
  const str = String(raw ?? "").trim();
  if (!/^\d{1,10}$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export function createMetadataRouter(options = {}) {
  const router = express.Router();
  const generalLimiter = options.rateLimiter || DEFAULT_RATE_LIMITER;

  router.use(
    makeRateLimitMiddleware(
      generalLimiter,
      "Too many metadata requests. Please pause briefly before retrying."
    )
  );

  router.get("/status", (_req, res) => {
    res.json(metadataProvider.getStatus());
  });

  router.get("/search", requireAdmin, async (req, res) => {
    try {
      const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
      if (!q || q.length > 120) {
        throw new MetadataProviderError(
          "INVALID_INPUT",
          "Provide a movie search query between 1 and 120 characters.",
          400
        );
      }

      let year;
      if (req.query.year !== undefined && String(req.query.year).trim() !== "") {
        const parsedYear = parsePositiveInt(req.query.year);
        if (!parsedYear || parsedYear < 1888 || parsedYear > 2100) {
          throw new MetadataProviderError(
            "INVALID_INPUT",
            "Release year must be between 1888 and 2100.",
            400
          );
        }
        year = parsedYear;
      }

      let language;
      if (typeof req.query.language === "string" && req.query.language.trim()) {
        const cleanedLang = req.query.language.trim();
        if (!/^[a-z]{2}(-[A-Z]{2})?$/.test(cleanedLang)) {
          throw new MetadataProviderError(
            "INVALID_INPUT",
            "Language must be a valid ISO code (e.g. en-US, hi, bn).",
            400
          );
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
      handleMetadataError(res, err);
    }
  });

  router.post("/match", requireAdmin, async (req, res) => {
    try {
      const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
      if (!title || title.length > 150) {
        throw new MetadataProviderError(
          "INVALID_INPUT",
          "Movie title is required for matching.",
          400
        );
      }

      const originalTitle =
        typeof req.body?.originalTitle === "string"
          ? req.body.originalTitle.trim()
          : undefined;
      const releaseDate =
        typeof req.body?.releaseDate === "string"
          ? req.body.releaseDate.trim()
          : undefined;
      const releaseYear =
        typeof req.body?.releaseYear === "number"
          ? req.body.releaseYear
          : extractReleaseYear(releaseDate);
      const originalLanguage =
        typeof req.body?.originalLanguage === "string"
          ? req.body.originalLanguage.trim()
          : undefined;
      const language = Array.isArray(req.body?.language)
        ? req.body.language.filter((l) => typeof l === "string")
        : undefined;
      const imdbId = extractImdbId(req.body?.imdbId || req.body?.imdbUrl);
      const tmdbId = parsePositiveInt(req.body?.tmdbId) || undefined;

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
        return res.json(match);
      }

      if (imdbId) {
        const found = await metadataProvider.findByImdbId(imdbId);
        if (found) {
          const match = rankMovieCandidates(
            { title, originalTitle, releaseDate, releaseYear, originalLanguage, language, imdbId },
            [found]
          );
          return res.json(match);
        }
      }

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
      handleMetadataError(res, err);
    }
  });

  router.get("/movie/:tmdbId", async (req, res) => {
    try {
      const tmdbId = parsePositiveInt(req.params.tmdbId);
      if (!tmdbId) {
        throw new MetadataProviderError(
          "INVALID_INPUT",
          "tmdbId must be a positive integer.",
          400
        );
      }

      const castPage = parsePositiveInt(req.query.castPage) || 1;
      const castLimit = parsePositiveInt(req.query.castLimit) || 40;
      const payload = await metadataProvider.getMovieDetails(tmdbId, {
        castPage,
        castLimit: Math.min(100, castLimit),
      });
      res.json(payload);
    } catch (err) {
      handleMetadataError(res, err);
    }
  });

  router.get("/movie/:tmdbId/credits", async (req, res) => {
    try {
      const tmdbId = parsePositiveInt(req.params.tmdbId);
      if (!tmdbId) {
        throw new MetadataProviderError(
          "INVALID_INPUT",
          "tmdbId must be a positive integer.",
          400
        );
      }
      res.json(await metadataProvider.getMovieCredits(tmdbId));
    } catch (err) {
      handleMetadataError(res, err);
    }
  });

  router.get("/movie/:tmdbId/images", async (req, res) => {
    try {
      const tmdbId = parsePositiveInt(req.params.tmdbId);
      if (!tmdbId) {
        throw new MetadataProviderError(
          "INVALID_INPUT",
          "tmdbId must be a positive integer.",
          400
        );
      }
      res.json(await metadataProvider.getMovieImages(tmdbId));
    } catch (err) {
      handleMetadataError(res, err);
    }
  });

  router.get("/movie/:tmdbId/videos", async (req, res) => {
    try {
      const tmdbId = parsePositiveInt(req.params.tmdbId);
      if (!tmdbId) {
        throw new MetadataProviderError(
          "INVALID_INPUT",
          "tmdbId must be a positive integer.",
          400
        );
      }
      res.json(await metadataProvider.getMovieVideos(tmdbId));
    } catch (err) {
      handleMetadataError(res, err);
    }
  });

  router.get("/person/:tmdbPersonId", async (req, res) => {
    try {
      const tmdbPersonId = parsePositiveInt(req.params.tmdbPersonId);
      if (!tmdbPersonId) {
        throw new MetadataProviderError(
          "INVALID_INPUT",
          "tmdbPersonId must be a positive integer.",
          400
        );
      }
      res.json(await metadataProvider.getPersonDetails(tmdbPersonId));
    } catch (err) {
      handleMetadataError(res, err);
    }
  });

  router.get("/person/:tmdbPersonId/filmography", async (req, res) => {
    try {
      const tmdbPersonId = parsePositiveInt(req.params.tmdbPersonId);
      if (!tmdbPersonId) {
        throw new MetadataProviderError(
          "INVALID_INPUT",
          "tmdbPersonId must be a positive integer.",
          400
        );
      }
      res.json(await metadataProvider.getPersonFilmography(tmdbPersonId));
    } catch (err) {
      handleMetadataError(res, err);
    }
  });

  router.post("/cache/clear", requireAdmin, (_req, res) => {
    const cleared = metadataProvider.clearCache();
    res.json({ cleared, timestamp: new Date().toISOString() });
  });

  return router;
}

export default createMetadataRouter();
