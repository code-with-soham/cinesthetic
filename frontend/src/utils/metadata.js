const LANGUAGE_NAME_TO_ISO = {
  english: 'en',
  hindi: 'hi',
  bengali: 'bn',
  bangla: 'bn',
  korean: 'ko',
  tamil: 'ta',
  telugu: 'te',
  malayalam: 'ml',
  kannada: 'kn',
  marathi: 'mr',
  gujarati: 'gu',
  punjabi: 'pa',
  japanese: 'ja',
  french: 'fr',
  spanish: 'es',
  german: 'de',
  italian: 'it',
  mandarin: 'zh',
  chinese: 'zh',
  cantonese: 'cn',
  russian: 'ru',
  arabic: 'ar',
  portuguese: 'pt',
};

const ISO_TO_LANGUAGE_NAME = {
  en: 'English',
  hi: 'Hindi',
  bn: 'Bengali',
  ko: 'Korean',
  ta: 'Tamil',
  te: 'Telugu',
  ml: 'Malayalam',
  kn: 'Kannada',
  mr: 'Marathi',
  gu: 'Gujarati',
  pa: 'Punjabi',
  ja: 'Japanese',
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  it: 'Italian',
  zh: 'Chinese',
  cn: 'Cantonese',
  ru: 'Russian',
  ar: 'Arabic',
  pt: 'Portuguese',
};

export function extractImdbId(value) {
  if (!value) return undefined;
  const match = value.match(/\b(tt\d{5,12})\b/i);
  return match ? match[1].toLowerCase() : undefined;
}

export function extractReleaseYear(releaseDate) {
  if (!releaseDate) return undefined;
  const match = releaseDate.match(/\b(18\d{2}|19\d{2}|20\d{2}|21\d{2})\b/);
  return match ? Number(match[1]) : undefined;
}

export function formatRuntimeMinutes(minutes) {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    return undefined;
  }
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

export function normalizeTitle(title) {
  return String(title || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function languageNameToIso(lang) {
  if (!lang) return undefined;
  const cleaned = lang.trim().toLowerCase();
  if (/^[a-z]{2}$/.test(cleaned)) return cleaned;
  const base = cleaned.split(/[\s(/,-]+/)[0];
  return LANGUAGE_NAME_TO_ISO[cleaned] || LANGUAGE_NAME_TO_ISO[base];
}

export function isoToLanguageName(iso) {
  if (!iso) return undefined;
  const cleaned = iso.trim().toLowerCase();
  return ISO_TO_LANGUAGE_NAME[cleaned] || (cleaned.length > 2 ? iso.trim() : cleaned.toUpperCase());
}

export function slugifyPersonId(name, tmdbPersonId) {
  if (typeof tmdbPersonId === 'number' && Number.isInteger(tmdbPersonId) && tmdbPersonId > 0) {
    return `tmdb-person-${tmdbPersonId}`;
  }
  const slug = normalizeTitle(name).replace(/\s+/g, '-');
  return `person-${slug || 'unknown'}`;
}

export function slugifyMovieId(title, releaseYear, tmdbId) {
  const base = normalizeTitle(title).replace(/\s+/g, '-') || 'movie';
  if (releaseYear) return `${base}-${releaseYear}`;
  if (tmdbId) return `${base}-${tmdbId}`;
  return base;
}

export function scoreMovieCandidate(local, candidate) {
  const reasons = [];
  const localImdbId = extractImdbId(local.imdbId || local.imdbUrl);
  const candImdbId = extractImdbId(candidate.imdbId);

  if (local.tmdbId && candidate.tmdbId === local.tmdbId) {
    return {
      candidate,
      score: 100,
      reasons: ['Exact TMDB ID match'],
      isExactExternalId: true,
    };
  }
  if (localImdbId && candImdbId && localImdbId === candImdbId) {
    return {
      candidate,
      score: 100,
      reasons: [`Exact IMDb ID match (${localImdbId})`],
      isExactExternalId: true,
    };
  }

  let score = 0;

  const localTitles = [local.title, local.originalTitle]
    .filter((t) => Boolean(t && t.trim()))
    .map(normalizeTitle);
  const candTitles = [candidate.title, candidate.originalTitle]
    .filter((t) => Boolean(t && t.trim()))
    .map(normalizeTitle);

  let titleMatched = false;
  if (localTitles.some((lt) => candTitles.includes(lt))) {
    score += 45;
    titleMatched = true;
    reasons.push('Exact normalized title match');
  } else {
    const localTokens = new Set(localTitles[0]?.split(' ').filter(Boolean) || []);
    let bestOverlap = 0;
    for (const ct of candTitles) {
      const candTokens = new Set(ct.split(' ').filter(Boolean));
      const intersection = [...localTokens].filter((t) => candTokens.has(t)).length;
      const union = new Set([...localTokens, ...candTokens]).size;
      if (union > 0) bestOverlap = Math.max(bestOverlap, intersection / union);
    }
    if (bestOverlap >= 0.7) {
      score += 32;
      titleMatched = true;
      reasons.push('High title token overlap');
    } else if (bestOverlap >= 0.45) {
      score += 18;
      reasons.push('Partial title match');
    } else {
      score -= 15;
      reasons.push('Title mismatch');
    }
  }

  const localYear = local.releaseYear || extractReleaseYear(local.releaseDate);
  const candYear = candidate.releaseYear || extractReleaseYear(candidate.releaseDate);

  if (localYear && candYear) {
    const diff = Math.abs(localYear - candYear);
    if (diff === 0) {
      score += 35;
      reasons.push(`Exact release year (${candYear})`);
    } else if (diff === 1) {
      score += 20;
      reasons.push(`Adjacent release year (${candYear} vs ${localYear})`);
    } else if (diff <= 2) {
      score += 5;
      reasons.push(`Near release year (${candYear} vs ${localYear})`);
    } else {
      score -= 30;
      reasons.push(`Release year mismatch (${candYear} vs ${localYear})`);
    }
  }

  const localLangIso =
    languageNameToIso(local.originalLanguage) ||
    languageNameToIso(local.language?.[0]);
  const candLangIso = languageNameToIso(candidate.originalLanguage);

  if (localLangIso && candLangIso) {
    if (localLangIso === candLangIso) {
      score += 20;
      reasons.push(`Original language match (${candLangIso.toUpperCase()})`);
    } else {
      score -= 18;
      reasons.push(`Language differs (${candLangIso.toUpperCase()} vs ${localLangIso.toUpperCase()})`);
    }
  }

  if (titleMatched && !localYear && !localLangIso) {
    score = Math.min(score, 65);
    reasons.push('Missing year & language — requires manual confirmation');
  }

  return {
    candidate,
    score: Math.max(0, Math.min(100, Math.round(score))),
    reasons,
    isExactExternalId: false,
  };
}

export function rankMovieCandidates(local, candidates) {
  if (!candidates || candidates.length === 0) {
    return { status: 'no_match', bestMatch: null, candidates: [] };
  }

  const scored = candidates
    .map((c) => scoreMovieCandidate(local, c))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (b.candidate.popularity || 0) - (a.candidate.popularity || 0);
    });

  const best = scored[0];
  const second = scored[1];

  if (best.isExactExternalId) {
    return { status: 'auto_matched', bestMatch: best, candidates: scored };
  }

  if (best.score < 45) {
    return { status: 'no_match', bestMatch: null, candidates: scored };
  }

  const hasClearMargin = !second || best.score - second.score >= 12;
  if (best.score >= 82 && hasClearMargin) {
    return { status: 'auto_matched', bestMatch: best, candidates: scored };
  }

  return { status: 'needs_confirmation', bestMatch: best, candidates: scored };
}

export function detectMissingMetadata(movie) {
  const missing = [];
  if (!movie.tmdbId) missing.push('TMDB ID');
  if (!movie.poster?.trim()) missing.push('Poster');
  if (!movie.backdrop?.trim()) missing.push('Backdrop');
  if (!movie.synopsis?.trim()) missing.push('Synopsis');
  if (!movie.tagline?.trim()) missing.push('Tagline');
  if (!movie.releaseDate?.trim()) missing.push('Release Date');
  if (!movie.duration?.trim() && !movie.runtimeMinutes) missing.push('Runtime');
  if (!movie.cast || movie.cast.length === 0) missing.push('Cast');
  if (!movie.crew || movie.crew.length === 0) missing.push('Crew Details');
  if (!movie.trailerUrl?.trim() && (!movie.videos || movie.videos.length === 0)) {
    missing.push('Trailer');
  }
  if (!movie.productionCountries || movie.productionCountries.length === 0) {
    missing.push('Production Countries');
  }
  if (!movie.productionCompanies || movie.productionCompanies.length === 0) {
    missing.push('Production Companies');
  }
  if (!movie.tmdbRating) missing.push('TMDB Rating');
  return missing;
}

export function deduplicateCast(cast) {
  const seen = new Set();
  const result = [];
  for (const member of cast) {
    const key = member.tmdbPersonId
      ? `tmdb:${member.tmdbPersonId}`
      : `name:${normalizeTitle(member.name)}:${normalizeTitle(member.role || '')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      ...member,
      id: member.id || slugifyPersonId(member.name, member.tmdbPersonId),
    });
  }
  return result.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
}

export function deduplicateCrew(crew) {
  const seen = new Set();
  const result = [];
  for (const member of crew) {
    const key = `${member.tmdbPersonId || normalizeTitle(member.name)}::${normalizeTitle(member.job)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      ...member,
      id: member.id || slugifyPersonId(member.name, member.tmdbPersonId),
    });
  }
  return result;
}

export function mergeMovieMetadata(existing, incoming, options) {
  const manualOverrides = new Set(existing.metadataSync?.manualOverrides || []);
  const canUpdate = (field) => !manualOverrides.has(field);

  const pickString = (field, currentVal, nextVal) => {
    if (!canUpdate(field)) return currentVal;
    if (nextVal && nextVal.trim()) return nextVal.trim();
    return currentVal;
  };

  const pickRequiredString = (field, currentVal, nextVal) => {
    if (!canUpdate(field)) return currentVal;
    if (nextVal && nextVal.trim()) return nextVal.trim();
    return currentVal;
  };

  const pickArray = (field, currentVal, nextVal) => {
    if (!canUpdate(field)) return currentVal;
    if (nextVal && nextVal.length > 0) return nextVal;
    return currentVal;
  };

  const existingImdbId = extractImdbId(existing.imdbId || existing.imdbUrl);
  const resolvedImdbId = existingImdbId || extractImdbId(incoming.imdbId || incoming.imdbUrl);
  const resolvedImdbUrl =
    existing.imdbUrl ||
    incoming.imdbUrl ||
    (resolvedImdbId ? `https://www.imdb.com/title/${resolvedImdbId}/` : undefined);

  const mergedRuntime =
    canUpdate('runtimeMinutes') && incoming.runtimeMinutes && incoming.runtimeMinutes > 0
      ? incoming.runtimeMinutes
      : existing.runtimeMinutes;

  const formattedIncomingDuration = formatRuntimeMinutes(incoming.runtimeMinutes);
  const mergedDuration = pickRequiredString('duration', existing.duration, formattedIncomingDuration);

  const mergedCast =
    canUpdate('cast') && incoming.cast && incoming.cast.length > 0
      ? deduplicateCast(incoming.cast)
      : existing.cast;

  const mergedCrew =
    canUpdate('crew') && incoming.crew && incoming.crew.length > 0
      ? deduplicateCrew(incoming.crew)
      : existing.crew;

  const preservedImdbRating =
    existing.imdbRating ||
    (existing.imdbUrl && existing.rating > 0
      ? {
          source: 'imdb',
          label: 'IMDb Reference',
          score: existing.rating,
          scale: 10,
          voteCount: existing.voteCount || 0,
        }
      : undefined);

  const mergedMovie = {
    ...existing,
    id: existing.id,
    tmdbId: incoming.tmdbId,
    imdbId: resolvedImdbId,
    imdbUrl: resolvedImdbUrl,
    title: pickRequiredString('title', existing.title, incoming.title ? incoming.title.toUpperCase() : undefined),
    originalTitle: pickString('originalTitle', existing.originalTitle, incoming.originalTitle),
    tagline: pickString('tagline', existing.tagline, incoming.tagline),
    synopsis: pickRequiredString('synopsis', existing.synopsis, incoming.overview),
    releaseDate: pickRequiredString('releaseDate', existing.releaseDate, incoming.releaseDate),
    releaseYear:
      (canUpdate('releaseYear') ? incoming.releaseYear : existing.releaseYear) ||
      extractReleaseYear(incoming.releaseDate || existing.releaseDate),
    runtimeMinutes: mergedRuntime,
    duration: mergedDuration,
    status: pickString('status', existing.status, incoming.status),
    originalLanguage: pickString('originalLanguage', existing.originalLanguage, incoming.originalLanguage),
    language: pickArray('language', existing.language, incoming.languages) || existing.language,
    genre: pickArray('genre', existing.genre, incoming.genres) || existing.genre,
    productionCountries: pickArray('productionCountries', existing.productionCountries, incoming.productionCountries),
    productionCompanies: pickArray('productionCompanies', existing.productionCompanies, incoming.productionCompanies),
    keywords: pickArray('keywords', existing.keywords, incoming.keywords),
    certification: pickRequiredString('certification', existing.certification, incoming.certification),
    poster: pickRequiredString('poster', existing.poster, incoming.poster),
    backdrop: pickRequiredString('backdrop', existing.backdrop, incoming.backdrop),
    galleryImages: pickArray('galleryImages', existing.galleryImages, incoming.galleryImages),
    cast: mergedCast,
    crew: mergedCrew,
    director: pickRequiredString('director', existing.director, incoming.director),
    videos: pickArray('videos', existing.videos, incoming.videos),
    trailerUrl: pickString('trailerUrl', existing.trailerUrl, incoming.trailerUrl),
    tmdbRating: incoming.tmdbRating || existing.tmdbRating,
    imdbRating: preservedImdbRating,
    relatedTmdbIds:
      incoming.relatedTmdbIds && incoming.relatedTmdbIds.length > 0
        ? incoming.relatedTmdbIds
        : existing.relatedTmdbIds,
  };

  mergedMovie.metadataSync = {
    provider: incoming.provider,
    providerName: incoming.providerName,
    externalId: String(incoming.tmdbId),
    imdbId: resolvedImdbId,
    status: 'synced',
    lastSyncedAt: incoming.retrievedAt,
    lastAttemptAt: incoming.retrievedAt,
    error: undefined,
    imageSource: incoming.imageSource,
    attributionText: incoming.attributionText,
    manualOverrides: Array.from(manualOverrides),
    missingFields: detectMissingMetadata(mergedMovie),
    matchConfidence: options?.matchConfidence ?? existing.metadataSync?.matchConfidence ?? 100,
  };

  return mergedMovie;
}

export function findDuplicateCatalogMovie(movies, incoming) {
  const incomingImdb = extractImdbId(incoming.imdbId);
  const incomingTitle = normalizeTitle(incoming.title);
  const incomingYear = incoming.releaseYear || extractReleaseYear(incoming.releaseDate);

  return movies.find((m) => {
    if (incoming.tmdbId && m.tmdbId === incoming.tmdbId) return true;
    const mImdb = extractImdbId(m.imdbId || m.imdbUrl);
    if (incomingImdb && mImdb && incomingImdb === mImdb) return true;
    const mTitle = normalizeTitle(m.title);
    const mYear = m.releaseYear || extractReleaseYear(m.releaseDate);
    if (mTitle === incomingTitle && incomingYear && mYear && mYear === incomingYear) {
      return true;
    }
    return false;
  });
}

const DEPARTMENT_ORDER = [
  'Directing',
  'Writing',
  'Production',
  'Camera',
  'Sound',
  'Editing',
  'Art',
  'Costume & Make-Up',
  'Visual Effects',
];

export function groupCrewByDepartment(crew = []) {
  const map = new Map();
  for (const member of deduplicateCrew(crew)) {
    const dept = member.department?.trim() || 'Other';
    const list = map.get(dept) || [];
    list.push(member);
    map.set(dept, list);
  }

  return Array.from(map.entries())
    .map(([department, members]) => ({ department, members }))
    .sort((a, b) => {
      const idxA = DEPARTMENT_ORDER.indexOf(a.department);
      const idxB = DEPARTMENT_ORDER.indexOf(b.department);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.department.localeCompare(b.department);
    });
}

export function paginateCast(cast, page = 1, pageSize = 12) {
  const safePageSize = Math.max(1, pageSize);
  const total = cast.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const end = safePage * safePageSize;
  return {
    items: cast.slice(0, end),
    total,
    hasMore: end < total,
    page: safePage,
    totalPages,
  };
}

export function findRelatedMovies(movie, allMovies, limit = 4) {
  const targetGenres = new Set(movie.genre.map((g) => g.toLowerCase()));
  const targetCast = new Set(movie.cast.map((c) => normalizeTitle(c.name)));
  const targetDirector = normalizeTitle(movie.director);
  const recTmdbSet = new Set(movie.relatedTmdbIds || []);
  const explicitIds = new Set(movie.relatedMovieIds || []);

  return allMovies
    .filter((candidate) => candidate.id !== movie.id)
    .map((candidate) => {
      let relevance = 0;
      if (explicitIds.has(candidate.id)) relevance += 50;
      if (candidate.tmdbId && recTmdbSet.has(candidate.tmdbId)) relevance += 40;
      if (normalizeTitle(candidate.director) === targetDirector && targetDirector) relevance += 20;
      for (const g of candidate.genre) {
        if (targetGenres.has(g.toLowerCase())) relevance += 8;
      }
      for (const c of candidate.cast) {
        if (targetCast.has(normalizeTitle(c.name))) relevance += 10;
      }
      return { candidate, relevance };
    })
    .filter((entry) => entry.relevance > 0)
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

export function buildCatalogPersonProfile(identifier, movies) {
  const targetNormName = identifier.personName ? normalizeTitle(identifier.personName) : '';
  let resolvedName = identifier.personName || '';
  let resolvedAvatar;
  let resolvedTmdbId = identifier.tmdbPersonId;
  let knownForDepartment;

  const actingCredits = [];
  const directingCredits = [];
  const otherCrewCredits = [];
  const seenKeys = new Set();

  const matchesPerson = (name, id, tmdbId) => {
    if (identifier.tmdbPersonId && tmdbId && identifier.tmdbPersonId === tmdbId) return true;
    if (identifier.personId && id && identifier.personId === id) return true;
    if (identifier.personId && slugifyPersonId(name, tmdbId) === identifier.personId) return true;
    if (targetNormName && normalizeTitle(name) === targetNormName) return true;
    return false;
  };

  for (const movie of movies) {
    const year = movie.releaseYear || extractReleaseYear(movie.releaseDate);

    for (const c of movie.cast) {
      if (matchesPerson(c.name, c.id, c.tmdbPersonId)) {
        if (!resolvedName) resolvedName = c.name;
        if (!resolvedAvatar && c.avatar) resolvedAvatar = c.avatar;
        if (!resolvedTmdbId && c.tmdbPersonId) resolvedTmdbId = c.tmdbPersonId;
        if (!knownForDepartment) knownForDepartment = c.knownForDepartment || 'Acting';

        const key = `act:${movie.id}:${normalizeTitle(c.role)}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          actingCredits.push({
            id: movie.id,
            tmdbMovieId: movie.tmdbId,
            title: movie.title,
            originalTitle: movie.originalTitle,
            releaseYear: year,
            role: c.role || 'Cast',
            department: 'Acting',
            poster: movie.poster,
            mediaType: 'movie',
            catalogMovieId: movie.id,
          });
        }
      }
    }

    for (const cr of movie.crew || []) {
      if (matchesPerson(cr.name, cr.id, cr.tmdbPersonId)) {
        if (!resolvedName) resolvedName = cr.name;
        if (!resolvedAvatar && cr.avatar) resolvedAvatar = cr.avatar;
        if (!resolvedTmdbId && cr.tmdbPersonId) resolvedTmdbId = cr.tmdbPersonId;
        if (!knownForDepartment) knownForDepartment = cr.department || cr.job;

        const isDirector = cr.job.toLowerCase() === 'director' || cr.department === 'Directing';
        const key = `crew:${movie.id}:${normalizeTitle(cr.job)}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          const item = {
            id: movie.id,
            tmdbMovieId: movie.tmdbId,
            title: movie.title,
            originalTitle: movie.originalTitle,
            releaseYear: year,
            role: cr.job,
            department: isDirector ? 'Directing' : 'Crew',
            poster: movie.poster,
            mediaType: 'movie',
            catalogMovieId: movie.id,
          };
          if (isDirector) directingCredits.push(item);
          else otherCrewCredits.push(item);
        }
      }
    }

    const directors = String(movie.director || '')
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);
    for (const dirName of directors) {
      if (matchesPerson(dirName)) {
        if (!resolvedName) resolvedName = dirName;
        if (!knownForDepartment) knownForDepartment = 'Directing';
        const key = `crew:${movie.id}:director`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          directingCredits.push({
            id: movie.id,
            tmdbMovieId: movie.tmdbId,
            title: movie.title,
            originalTitle: movie.originalTitle,
            releaseYear: year,
            role: 'Director',
            department: 'Directing',
            poster: movie.poster,
            mediaType: 'movie',
            catalogMovieId: movie.id,
          });
        }
      }
    }
  }

  if (!resolvedName) return null;

  const sortByYearDesc = (a, b) => (b.releaseYear || 0) - (a.releaseYear || 0);

  return {
    id: identifier.personId || slugifyPersonId(resolvedName, resolvedTmdbId),
    tmdbPersonId: resolvedTmdbId,
    name: resolvedName,
    avatar: resolvedAvatar,
    knownForDepartment:
      knownForDepartment || (directingCredits.length > actingCredits.length ? 'Directing' : 'Acting'),
    actingCredits: actingCredits.sort(sortByYearDesc),
    directingCredits: directingCredits.sort(sortByYearDesc),
    otherCrewCredits: otherCrewCredits.sort(sortByYearDesc),
    source: 'catalog',
  };
}
