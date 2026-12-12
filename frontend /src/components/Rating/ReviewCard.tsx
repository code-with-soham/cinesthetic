import React from 'react';
import { ThumbsUp, BadgeCheck } from 'lucide-react';
import { Review } from '../../types';
import { formatRatingScore, getAuthorInitials } from '../../utils/ratings';
import { RatingStars } from './RatingStars';

interface ReviewCardProps {
  review: Review;
  currentUserId: string;
  onToggleHelpful: (reviewId: string) => void;
}

export const ReviewCard: React.FC<ReviewCardProps> = ({
  review,
  currentUserId,
  onToggleHelpful,
}) => {
  const initials = getAuthorInitials(review.author);
  const helpfulCount = review.helpfulCount || 0;
  const hasMarkedHelpful = Boolean(review.helpfulBy?.includes(currentUserId));
  const isOwnReview = Boolean(review.userId && review.userId === currentUserId);

  return (
    <article className="p-5 sm:p-6 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] flex flex-col justify-between gap-4">
      <div className="space-y-3.5">
        {/* Header: Author + Rating */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              aria-hidden="true"
              className="w-9 h-9 rounded-circle bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center font-mono text-xs font-medium text-[var(--brand-orange)] shrink-0"
            >
              {initials}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4 className="font-medium text-sm text-[var(--text-primary)] truncate">
                  {review.author}
                </h4>
                {isOwnReview && (
                  <span className="px-1.5 py-0.5 rounded-badge bg-[var(--brand-orange)]/15 text-[var(--brand-orange)] font-mono text-[10px] font-medium leading-none">
                    You
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-mono text-[var(--text-muted)] tabular-nums mt-0.5">
                <span>{review.date}</span>
                {review.updatedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Edited</span>
                  </>
                )}
                {review.verified && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                      <BadgeCheck className="w-3 h-3 text-[var(--brand-orange)] shrink-0" />
                      Verified
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 pt-0.5">
            <RatingStars value={review.rating} maxScale={5} size="xs" className="hidden xs:inline-flex" />
            <span className="px-2 py-0.5 rounded-badge bg-[var(--surface-elevated)] border border-[var(--border-subtle)] font-mono text-xs font-medium text-[var(--text-primary)] tabular-nums">
              {formatRatingScore(review.rating, 5)}
            </span>
          </div>
        </div>

        {/* Review Body */}
        {review.comment.trim() ? (
          <p className="type-editorial-quote text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
            “{review.comment}”
          </p>
        ) : (
          <p className="text-xs text-[var(--text-muted)] italic">
            Submitted a star rating without a written review.
          </p>
        )}
      </div>

      {/* Minimal Utility Footer: Helpful Toggle */}
      <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onToggleHelpful(review.id)}
          aria-pressed={hasMarkedHelpful}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-button text-xs font-medium transition-colors cursor-pointer ${
            hasMarkedHelpful
              ? 'bg-[var(--brand-orange)]/15 text-[var(--brand-orange)] border border-[var(--brand-orange)]/30'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent'
          }`}
        >
          <ThumbsUp className={`w-3.5 h-3.5 shrink-0 ${hasMarkedHelpful ? 'fill-current' : ''}`} />
          <span>Helpful</span>
          {helpfulCount > 0 && (
            <span className="font-mono text-[11px] tabular-nums">({helpfulCount})</span>
          )}
        </button>
      </div>
    </article>
  );
};
