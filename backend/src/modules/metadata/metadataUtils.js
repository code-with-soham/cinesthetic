const LANGUAGE_NAME_TO_ISO = {
  english: "en",
  hindi: "hi",
  bengali: "bn",
  bangla: "bn",
  korean: "ko",
  tamil: "ta",
  telugu: "te",
  malayalam: "ml",
  kannada: "kn",
  marathi: "mr",
  gujarati: "gu",
  punjabi: "pa",
  japanese: "ja",
  french: "fr",
  spanish: "es",
  german: "de",
  italian: "it",
  mandarin: "zh",
  chinese: "zh",
  cantonese: "cn",
  russian: "ru",
  arabic: "ar",
  portuguese: "pt",
};

const ISO_TO_LANGUAGE_NAME = {
  en: "English",
  hi: "Hindi",
  bn: "Bengali",
  ko: "Korean",
  ta: "Tamil",
  te: "Telugu",
  ml: "Malayalam",
  kn: "Kannada",
  mr: "Marathi",
  gu: "Gujarati",
  pa: "Punjabi",
  ja: "Japanese",
  fr: "French",
  es: "Spanish",
  de: "German",
  it: "Italian",
  zh: "Chinese",
  cn: "Cantonese",
  ru: "Russian",
  ar: "Arabic",
  pt: "Portuguese",
};

export function extractImdbId(value) {
  if (!value) return undefined;
  const match = String(value).match(/\b(tt\d{5,12})\b/i);
  return match ? match[1].toLowerCase() : undefined;
}

export function extractReleaseYear(releaseDate) {
  if (!releaseDate) return undefined;
  const match = String(releaseDate).match(/\b(18\d{2}|19\d{2}|20\d{2}|21\d{2})\b/);
  return match ? Number(match[1]) : undefined;
}

export function normalizeTitle(title) {
  return String(title || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function languageNameToIso(lang) {
  if (!lang) return undefined;
  const cleaned = String(lang).trim().toLowerCase();
  if (/^[a-z]{2}$/.test(cleaned)) return cleaned;
  const base = cleaned.split(/[\s(/,-]+/)[0];
  return LANGUAGE_NAME_TO_ISO[cleaned] || LANGUAGE_NAME_TO_ISO[base];
}

export function isoToLanguageName(iso) {
  if (!iso) return undefined;
  const cleaned = String(iso).trim().toLowerCase();
  return ISO_TO_LANGUAGE_NAME[cleaned] || (cleaned.length > 2 ? String(iso).trim() : cleaned.toUpperCase());
}

export function slugifyPersonId(name, tmdbPersonId) {
  if (typeof tmdbPersonId === "number" && Number.isInteger(tmdbPersonId) && tmdbPersonId > 0) {
    return `tmdb-person-${tmdbPersonId}`;
  }
  const slug = normalizeTitle(name).replace(/\s+/g, "-");
  return `person-${slug || "unknown"}`;
}

export function deduplicateCast(cast) {
  const seen = new Set();
  const result = [];
  for (const member of cast) {
    const key = member.tmdbPersonId
      ? `tmdb:${member.tmdbPersonId}`
      : `name:${normalizeTitle(member.name)}:${normalizeTitle(member.role || "")}`;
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

export function scoreMovieCandidate(local, candidate) {
  const reasons = [];
  const localImdbId = extractImdbId(local.imdbId || local.imdbUrl);
  const candImdbId = extractImdbId(candidate.imdbId);

  if (local.tmdbId && candidate.tmdbId === local.tmdbId) {
    return {
      candidate,
      score: 100,
      reasons: ["Exact TMDB ID match"],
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
    reasons.push("Exact normalized title match");
  } else {
    const localTokens = new Set(localTitles[0]?.split(" ").filter(Boolean) || []);
    let bestOverlap = 0;
    for (const ct of candTitles) {
      const candTokens = new Set(ct.split(" ").filter(Boolean));
      const intersection = [...localTokens].filter((t) => candTokens.has(t)).length;
      const union = new Set([...localTokens, ...candTokens]).size;
      if (union > 0) bestOverlap = Math.max(bestOverlap, intersection / union);
    }
    if (bestOverlap >= 0.7) {
      score += 32;
      titleMatched = true;
      reasons.push("High title token overlap");
    } else if (bestOverlap >= 0.45) {
      score += 18;
      reasons.push("Partial title match");
    } else {
      score -= 15;
      reasons.push("Title mismatch");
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
    reasons.push("Missing year & language — requires manual confirmation");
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
    return { status: "no_match", bestMatch: null, candidates: [] };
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
    return { status: "auto_matched", bestMatch: best, candidates: scored };
  }

  if (best.score < 45) {
    return { status: "no_match", bestMatch: null, candidates: scored };
  }

  const hasClearMargin = !second || best.score - second.score >= 12;
  if (best.score >= 82 && hasClearMargin) {
    return { status: "auto_matched", bestMatch: best, candidates: scored };
  }

  return { status: "needs_confirmation", bestMatch: best, candidates: scored };
}
