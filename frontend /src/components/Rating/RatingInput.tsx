import React, { useState, useEffect } from 'react';
import { Star, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Review } from '../../types';
import {
  STAR_RATING_LABELS,
  MAX_REVIEW_LENGTH,
  validateRatingSubmission,
} from '../../utils/ratings';

interface RatingInputProps {
  itemType: 'movie' | 'event';
  itemTitle: string;
  authorLabel: string;
  existingReview?: Review;
  onSubmit: (rating: number, comment: string) => Promise<{ success: boolean; error?: string }>;
}

export const RatingInput: React.FC<RatingInputProps> = ({
  itemType,
  itemTitle,
  authorLabel,
  existingReview,
  onSubmit,
}) => {
  const [selectedRating, setSelectedRating] = useState<number>(
    existingReview ? Math.min(5, Math.max(1, Math.round(existingReview.rating))) : 0
  );
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>(existingReview?.comment || '');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setSelectedRating(
      existingReview ? Math.min(5, Math.max(1, Math.round(existingReview.rating))) : 0
    );
    setComment(existingReview?.comment || '');
    setErrorMessage(null);
    setSuccessMessage(null);
  }, [existingReview?.id, itemTitle]);

  const activeRating = hoverRating || selectedRating;
  const activeLabel = activeRating ? STAR_RATING_LABELS[activeRating] : 'Select a rating';
  const noun = itemType === 'movie' ? 'film' : 'event';

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, starValue: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedRating(Math.min(5, starValue + 1));
      setErrorMessage(null);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedRating(Math.max(1, starValue - 1));
      setErrorMessage(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const validation = validateRatingSubmission(selectedRating, comment);
    if (!validation.valid) {
      setErrorMessage(validation.error || 'Please choose a valid rating.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onSubmit(selectedRating, validation.cleanedComment);
      if (result.success) {
        setSuccessMessage(
          existingReview
            ? 'Your rating has been updated.'
            : 'Thank you — your rating has been saved.'
        );
      } else {
        setErrorMessage(result.error || 'Unable to save your rating right now. Please try again.');
      }
    } catch {
      setErrorMessage('Unable to save your rating right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-5 sm:p-6 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-4"
      aria-label={existingReview ? `Update your rating for ${itemTitle}` : `Rate ${itemTitle}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-medium text-base sm:text-[17px] tracking-[-0.015em] text-[var(--text-primary)]">
            {existingReview ? `Update your rating` : `Rate this ${noun}`}
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Posting as <span className="text-[var(--text-secondary)] font-medium">{authorLabel}</span>
          </p>
        </div>

        <div className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
          {activeRating > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="text-[var(--brand-orange)] font-semibold">{activeRating} / 5</span>
              <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
              <span>{activeLabel}</span>
            </span>
          ) : (
            <span className="text-[var(--text-muted)]">Tap a star to rate</span>
          )}
        </div>
      </div>

      {/* Accessible Touch-Friendly 5-Star Selector */}
      <div
        role="radiogroup"
        aria-label={`Star rating for ${itemTitle}`}
        className="flex items-center gap-1 sm:gap-1.5"
        onMouseLeave={() => setHoverRating(0)}
      >
        {[1, 2, 3, 4, 5].map((starValue) => {
          const isFilled = starValue <= activeRating;
          const isChecked = selectedRating === starValue;

          return (
            <button
              key={starValue}
              type="button"
              role="radio"
              aria-checked={isChecked}
              aria-label={`Rate ${starValue} out of 5 stars (${STAR_RATING_LABELS[starValue]})`}
              onClick={() => {
                setSelectedRating(starValue);
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              onMouseEnter={() => setHoverRating(starValue)}
              onKeyDown={(e) => handleKeyDown(e, starValue)}
              disabled={isSubmitting}
              className="min-w-[44px] min-h-[44px] rounded-button flex items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] cursor-pointer disabled:opacity-50"
            >
              <Star
                className={`w-6 h-6 sm:w-7 sm:h-7 transition-colors ${
                  isFilled
                    ? 'text-[var(--brand-orange)] fill-[var(--brand-orange)]'
                    : 'text-zinc-600 hover:text-zinc-400'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Optional Written Review */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`review-comment-${itemTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
            className="text-xs font-medium text-[var(--text-secondary)]"
          >
            Review <span className="text-[var(--text-muted)] font-normal">(optional)</span>
          </label>
          {comment.length > 0 && (
            <span
              className={`text-[11px] font-mono tabular-nums ${
                comment.length > MAX_REVIEW_LENGTH ? 'text-red-400' : 'text-[var(--text-muted)]'
              }`}
            >
              {comment.length}/{MAX_REVIEW_LENGTH}
            </span>
          )}
        </div>

        <textarea
          id={`review-comment-${itemTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            if (errorMessage) setErrorMessage(null);
            if (successMessage) setSuccessMessage(null);
          }}
          rows={3}
          disabled={isSubmitting}
          placeholder={`Share what stood out about this ${noun} — direction, atmosphere, sound, or performance...`}
          className="w-full px-3.5 py-3 rounded-input bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:border-[var(--brand-orange)] focus:outline-none text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] resize-y min-h-[84px] transition-colors"
        />
      </div>

      {/* Inline Feedback Messages */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 px-3.5 py-2.5 rounded-button bg-red-500/10 border border-red-500/25 text-xs text-red-400"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 px-3.5 py-2.5 rounded-button bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-400"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Submit Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-[var(--text-muted)]">
          Ratings update the community score immediately.
        </p>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-xs sm:text-[13px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Saving rating...</span>
            </>
          ) : (
            <span>{existingReview ? 'Update Rating' : 'Submit Rating'}</span>
          )}
        </button>
      </div>
    </form>
  );
};
