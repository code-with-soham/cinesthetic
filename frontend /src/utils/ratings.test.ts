import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidRating,
  formatRatingScore,
  normalizeToFiveStars,
  formatRatingCount,
  computeCommunitySummary,
  validateRatingSubmission,
  sortReviews,
  getAuthorInitials,
  MAX_REVIEW_LENGTH,
} from './ratings';
import { Review } from '../types';

describe('Rating validation and formatting', () => {
  it('validates scores strictly within (0, maxScale]', () => {
    assert.equal(isValidRating(8.5, 10), true);
    assert.equal(isValidRating(5, 5), true);
    assert.equal(isValidRating(0, 10), false);
    assert.equal(isValidRating(-1, 5), false);
    assert.equal(isValidRating(5.1, 5), false);
    assert.equal(isValidRating(10.5, 10), false);
    assert.equal(isValidRating(NaN, 10), false);
    assert.equal(isValidRating(null, 10), false);
    assert.equal(isValidRating(undefined, 5), false);
  });

  it('formats valid scores to one decimal place and returns empty string for invalid values', () => {
    assert.equal(formatRatingScore(9, 10), '9.0');
    assert.equal(formatRatingScore(8.54, 10), '8.5');
    assert.equal(formatRatingScore(4.8, 5), '4.8');
    assert.equal(formatRatingScore(0, 5), '');
    assert.equal(formatRatingScore(12, 10), '');
  });

  it('normalizes ratings from /10 or /5 scales cleanly onto 0..5 stars', () => {
    assert.equal(normalizeToFiveStars(10, 10), 5);
    assert.equal(normalizeToFiveStars(8.5, 10), 4.25);
    assert.equal(normalizeToFiveStars(4.5, 5), 4.5);
    assert.equal(normalizeToFiveStars(0, 10), 0);
  });

  it('formats rating counts accurately across singular, plural, thousands, and millions', () => {
    assert.equal(formatRatingCount(0), 'No ratings');
    assert.equal(formatRatingCount(1), '1 rating');
    assert.equal(formatRatingCount(2, 'review'), '2 reviews');
    assert.equal(formatRatingCount(1450), '1.5k ratings');
    assert.equal(formatRatingCount(165000), '165k ratings');
    assert.equal(formatRatingCount(2100000), '2.1M ratings');
    assert.equal(formatRatingCount(-5), 'No ratings');
  });
});

describe('Community rating summary & distribution math', () => {
  it('returns empty status and zeroed distribution when no reviews exist', () => {
    const summary = computeCommunitySummary([]);
    assert.equal(summary.average, null);
    assert.equal(summary.count, 0);
    assert.equal(summary.status, 'empty');
    assert.deepEqual(
      summary.distribution.map((b) => [b.star, b.count, b.percentage]),
      [
        [5, 0, 0],
        [4, 0, 0],
        [3, 0, 0],
        [2, 0, 0],
        [1, 0, 0],
      ]
    );
  });

  it('flags 1-2 reviews as insufficient (early rating) while computing accurate average and buckets', () => {
    const reviews: Review[] = [
      { id: '1', author: 'A', rating: 5, date: 'Aug 2026', comment: 'Great', verified: true },
      { id: '2', author: 'B', rating: 4.8, date: 'Aug 2026', comment: 'Superb', verified: true },
    ];
    const summary = computeCommunitySummary(reviews);
    assert.equal(summary.average, 4.9);
    assert.equal(summary.count, 2);
    assert.equal(summary.status, 'insufficient');
    assert.equal(summary.distribution[0].star, 5);
    assert.equal(summary.distribution[0].count, 2);
    assert.equal(summary.distribution[0].percentage, 100);
    assert.equal(summary.distribution[1].count, 0);
  });

  it('reaches ready status at 3+ reviews and distributes star buckets accurately', () => {
    const reviews: Review[] = [
      { id: '1', author: 'A', rating: 5, date: 'Aug 2026', comment: '', verified: false },
      { id: '2', author: 'B', rating: 4, date: 'Aug 2026', comment: '', verified: false },
      { id: '3', author: 'C', rating: 3, date: 'Aug 2026', comment: '', verified: false },
      { id: '4', author: 'D', rating: 5, date: 'Aug 2026', comment: '', verified: false },
    ];
    const summary = computeCommunitySummary(reviews);
    assert.equal(summary.average, 4.3);
    assert.equal(summary.count, 4);
    assert.equal(summary.status, 'ready');
    assert.equal(summary.distribution.find((b) => b.star === 5)?.percentage, 50);
    assert.equal(summary.distribution.find((b) => b.star === 4)?.percentage, 25);
    assert.equal(summary.distribution.find((b) => b.star === 3)?.percentage, 25);
    assert.equal(summary.distribution.find((b) => b.star === 2)?.percentage, 0);
    assert.equal(summary.distribution.find((b) => b.star === 1)?.percentage, 0);
  });

  it('ignores invalid review rating values rather than skewing averages', () => {
    const reviews: Review[] = [
      { id: '1', author: 'A', rating: 4, date: 'Aug 2026', comment: '', verified: false },
      { id: '2', author: 'B', rating: 0, date: 'Aug 2026', comment: '', verified: false },
      { id: '3', author: 'C', rating: Number.NaN, date: 'Aug 2026', comment: '', verified: false },
    ];
    const summary = computeCommunitySummary(reviews);
    assert.equal(summary.count, 1);
    assert.equal(summary.average, 4.0);
  });
});

describe('Rating submission validation & review helpers', () => {
  it('validates star selection and optional comment length', () => {
    assert.equal(validateRatingSubmission(0, 'Nice').valid, false);
    assert.equal(validateRatingSubmission(3.5, 'Half').valid, false);
    assert.equal(validateRatingSubmission(5, '  Brilliant cinematography!  ').valid, true);
    assert.equal(validateRatingSubmission(5, '  Brilliant cinematography!  ').cleanedComment, 'Brilliant cinematography!');
    assert.equal(validateRatingSubmission(4, '').valid, true);
    assert.equal(validateRatingSubmission(4, 'x'.repeat(MAX_REVIEW_LENGTH + 1)).valid, false);
  });

  it('sorts reviews without mutating input array', () => {
    const input: Review[] = [
      { id: '1', author: 'A', rating: 3, date: 'Today', comment: '', verified: false, helpfulCount: 1 },
      { id: '2', author: 'B', rating: 5, date: 'Today', comment: '', verified: false, helpfulCount: 0 },
      { id: '3', author: 'C', rating: 4, date: 'Today', comment: '', verified: false, helpfulCount: 4 },
    ];
    const byHighest = sortReviews(input, 'highest');
    const byHelpful = sortReviews(input, 'helpful');
    assert.deepEqual(byHighest.map((r) => r.id), ['2', '3', '1']);
    assert.deepEqual(byHelpful.map((r) => r.id), ['3', '1', '2']);
    assert.deepEqual(input.map((r) => r.id), ['1', '2', '3']);
  });

  it('extracts clean editorial initials from author names', () => {
    assert.equal(getAuthorInitials('Marcus Vance (Film Critic)'), 'MV');
    assert.equal(getAuthorInitials('Elena Rostova'), 'ER');
    assert.equal(getAuthorInitials('Guest'), 'GU');
    assert.equal(getAuthorInitials(''), 'GU');
  });
});
