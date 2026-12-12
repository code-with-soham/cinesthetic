export const MIN_CONSENSUS_RATINGS = 3;
export const MAX_REVIEW_LENGTH = 600;

export const STAR_RATING_LABELS = {
  1: 'Poor',
  2: 'Below Average',
  3: 'Good',
  4: 'Great',
  5: 'Masterpiece',
};

export function isValidRating(value, maxScale = 10) {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= maxScale
  );
}

export function formatRatingScore(value, maxScale = 10) {
  if (!isValidRating(value, maxScale)) return '';
  return value.toFixed(1);
}

export function normalizeToFiveStars(value, maxScale = 5) {
  if (!isValidRating(value, maxScale) || maxScale <= 0) return 0;
  const ratio = (value / maxScale) * 5;
  return Math.max(0, Math.min(5, ratio));
}

export function formatRatingCount(count, singularNoun = 'rating') {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const pluralNoun = singularNoun.endsWith('s') ? singularNoun : `${singularNoun}s`;

  if (safeCount === 0) return `No ${pluralNoun}`;
  if (safeCount === 1) return `1 ${singularNoun}`;

  if (safeCount >= 1_000_000) {
    const millions = Math.round((safeCount / 1_000_000) * 10) / 10;
    const formatted =
      millions >= 10
        ? Math.round(millions).toString()
        : millions.toFixed(1).replace(/\.0$/, '');
    return `${formatted}M ${pluralNoun}`;
  }

  if (safeCount >= 1_000) {
    const thousands = Math.round((safeCount / 1_000) * 10) / 10;
    const formatted =
      thousands >= 100
        ? Math.round(thousands).toString()
        : thousands.toFixed(1).replace(/\.0$/, '');
    return `${formatted}k ${pluralNoun}`;
  }

  return `${safeCount} ${pluralNoun}`;
}

export function computeCommunitySummary(reviews) {
  const buckets = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const validReviews = (reviews || []).filter((r) => isValidRating(r.rating, 5));
  const count = validReviews.length;

  if (count === 0) {
    return {
      average: null,
      count: 0,
      status: 'empty',
      distribution: [5, 4, 3, 2, 1].map((star) => ({
        star,
        count: 0,
        percentage: 0,
      })),
    };
  }

  let total = 0;
  for (const rev of validReviews) {
    total += rev.rating;
    const bucketStar = Math.min(5, Math.max(1, Math.round(rev.rating)));
    buckets[bucketStar] += 1;
  }

  const average = Math.round((total / count) * 10) / 10;
  const status = count < MIN_CONSENSUS_RATINGS ? 'insufficient' : 'ready';

  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: buckets[star],
    percentage: Math.round((buckets[star] / count) * 100),
  }));

  return {
    average,
    count,
    status,
    distribution,
  };
}

export function validateRatingSubmission(rating, comment = '') {
  const cleanedComment = comment.trim();

  if (!isValidRating(rating, 5) || !Number.isInteger(rating)) {
    return {
      valid: false,
      error: 'Select a star rating from 1 to 5 before submitting.',
      cleanedComment,
    };
  }

  if (cleanedComment.length > MAX_REVIEW_LENGTH) {
    return {
      valid: false,
      error: `Keep your review under ${MAX_REVIEW_LENGTH} characters (${cleanedComment.length}/${MAX_REVIEW_LENGTH}).`,
      cleanedComment,
    };
  }

  return {
    valid: true,
    cleanedComment,
  };
}

export function sortReviews(reviews, mode = 'newest') {
  const copy = [...reviews];
  if (mode === 'highest') {
    return copy.sort((a, b) => b.rating - a.rating);
  }
  if (mode === 'helpful') {
    return copy.sort(
      (a, b) => (b.helpfulCount || 0) - (a.helpfulCount || 0) || b.rating - a.rating
    );
  }
  return copy;
}

export function getAuthorInitials(author) {
  const cleaned = String(author || '').replace(/\([^)]*\)/g, '').trim();
  if (!cleaned) return 'GU';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
