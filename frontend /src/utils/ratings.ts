import { Review } from '../types';

export const MIN_CONSENSUS_RATINGS = 3;
export const MAX_REVIEW_LENGTH = 600;

export const STAR_RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Below Average',
  3: 'Good',
  4: 'Great',
  5: 'Masterpiece',
};

export interface RatingBucket {
  star: 5 | 4 | 3 | 2 | 1;
  count: number;
  percentage: number;
}

export type RatingStatus = 'empty' | 'insufficient' | 'ready';

export interface CommunityRatingSummary {
  average: number | null;
  count: number;
  status: RatingStatus;
  distribution: RatingBucket[];
}

export interface RatingValidationResult {
  valid: boolean;
  error?: string;
  cleanedComment: string;
}

export type ReviewSortMode = 'newest' | 'highest' | 'helpful';

/**
 * Validates that a rating value is a finite number strictly inside (0, maxScale].
 * Prevents unrated items (0, null, undefined, NaN, out-of-range) from displaying bogus scores.
 */
export function isValidRating(value: unknown, maxScale: number = 10): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= maxScale
  );
}

/**
 * Formats a numeric score consistently to one decimal place (e.g., 8.5, 9.0, 4.8).
 */
export function formatRatingScore(value: number, maxScale: number = 10): string {
  if (!isValidRating(value, maxScale)) return '';
  return value.toFixed(1);
}

/**
 * Normalizes a rating from its native scale (e.g. /10 or /5) onto a 0..5 star fill scale.
 */
export function normalizeToFiveStars(value: number, maxScale: number = 5): number {
  if (!isValidRating(value, maxScale) || maxScale <= 0) return 0;
  const ratio = (value / maxScale) * 5;
  return Math.max(0, Math.min(5, ratio));
}

/**
 * Formats rating/review counts cleanly without exaggerating or inventing data.
 */
export function formatRatingCount(count: number, singularNoun: string = 'rating'): string {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const pluralNoun = singularNoun.endsWith('s') ? singularNoun : `${singularNoun}s`;

  if (safeCount === 0) return `No ${pluralNoun}`;
  if (safeCount === 1) return `1 ${singularNoun}`;

  if (safeCount >= 1_000_000) {
    const millions = Math.round((safeCount / 1_000_000) * 10) / 10;
    const formatted = millions >= 10 ? Math.round(millions).toString() : millions.toFixed(1).replace(/\.0$/, '');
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

/**
 * Computes honest community rating summary and 5★ -> 1★ distribution strictly from real review records.
 */
export function computeCommunitySummary(reviews: Review[]): CommunityRatingSummary {
  const buckets: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const validReviews = (reviews || []).filter((r) => isValidRating(r.rating, 5));
  const count = validReviews.length;

  if (count === 0) {
    return {
      average: null,
      count: 0,
      status: 'empty',
      distribution: ([5, 4, 3, 2, 1] as const).map((star) => ({
        star,
        count: 0,
        percentage: 0,
      })),
    };
  }

  let total = 0;
  for (const rev of validReviews) {
    total += rev.rating;
    const bucketStar = Math.min(5, Math.max(1, Math.round(rev.rating))) as 1 | 2 | 3 | 4 | 5;
    buckets[bucketStar] += 1;
  }

  const average = Math.round((total / count) * 10) / 10;
  const status: RatingStatus = count < MIN_CONSENSUS_RATINGS ? 'insufficient' : 'ready';

  const distribution: RatingBucket[] = ([5, 4, 3, 2, 1] as const).map((star) => ({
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

/**
 * Validates interactive user rating and optional review submission.
 */
export function validateRatingSubmission(
  rating: number,
  comment: string = ''
): RatingValidationResult {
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

/**
 * Non-mutating review sorter supporting newest (insertion order), highest rated, and most helpful.
 */
export function sortReviews(reviews: Review[], mode: ReviewSortMode = 'newest'): Review[] {
  const copy = [...reviews];
  if (mode === 'highest') {
    return copy.sort((a, b) => b.rating - a.rating);
  }
  if (mode === 'helpful') {
    return copy.sort((a, b) => (b.helpfulCount || 0) - (a.helpfulCount || 0) || b.rating - a.rating);
  }
  return copy;
}

/**
 * Extracts clean 1-2 letter uppercase initials for editorial review avatars.
 */
export function getAuthorInitials(author: string): string {
  const cleaned = author.replace(/\([^)]*\)/g, '').trim();
  if (!cleaned) return 'GU';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
