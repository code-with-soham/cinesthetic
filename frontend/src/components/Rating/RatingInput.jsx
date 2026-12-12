import { useState, useEffect } from 'react';
import { Star, CheckCircle2, AlertCircle, Loader2, LogIn } from 'lucide-react';
import {
  STAR_RATING_LABELS,
  MAX_REVIEW_LENGTH,
  validateRatingSubmission,
} from '../../utils/ratings.js';

export const RatingInput = ({
  itemType,
  itemTitle,
  authorLabel,
  existingReview,
  isAuthenticated = false,
  onRequireAuth,
  onSubmit,
}) => {
  const [selectedRating, setSelectedRating] = useState(
    existingReview ? Math.min(5, Math.max(1, Math.round(existingReview.rating))) : 0
  );
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState(existingReview?.comment || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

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
  const inputId = `review-comment-${itemTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  const handleKeyDown = (e, starValue) => {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isAuthenticated) {
      if (onRequireAuth) onRequireAuth();
      setErrorMessage('Please sign in to submit your review.');
      return;
    }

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
      className="cine-card"
      style={{ padding: '1.375rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
      aria-label={existingReview ? `Update your rating for ${itemTitle}` : `Rate ${itemTitle}`}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <div>
          <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
            {existingReview ? 'Update your rating' : `Rate this ${noun}`}
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            {isAuthenticated ? (
              <>
                Posting as <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{authorLabel}</span>
              </>
            ) : (
              <span>Sign in to publish a verified rating and review</span>
            )}
          </p>
        </div>

        <div className="type-meta" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
          {activeRating > 0 ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
              <span style={{ color: 'var(--brand-orange)', fontWeight: 600 }}>{activeRating} / 5</span>
              <span style={{ color: 'var(--text-muted)' }} aria-hidden="true">·</span>
              <span>{activeLabel}</span>
            </span>
          ) : (
            <span style={{ color: 'var(--text-muted)' }}>Tap a star to rate</span>
          )}
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label={`Star rating for ${itemTitle}`}
        style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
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
              className="cine-star-radio-btn"
            >
              <Star
                size={26}
                style={{
                  color: isFilled ? 'var(--brand-orange)' : '#52525b',
                  fill: isFilled ? 'var(--brand-orange)' : 'none',
                  transition: 'color 0.15s ease',
                }}
              />
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
          <label htmlFor={inputId} style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
            Review <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
          </label>
          {comment.length > 0 && (
            <span
              className="type-meta"
              style={{
                fontSize: '11px',
                color: comment.length > MAX_REVIEW_LENGTH ? 'var(--color-red-light)' : 'var(--text-muted)',
              }}
            >
              {comment.length}/{MAX_REVIEW_LENGTH}
            </span>
          )}
        </div>

        <textarea
          id={inputId}
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            if (errorMessage) setErrorMessage(null);
            if (successMessage) setSuccessMessage(null);
          }}
          rows={3}
          disabled={isSubmitting}
          placeholder={`Share what stood out about this ${noun} — direction, atmosphere, sound, or performance...`}
          className="cine-textarea"
          style={{ backgroundColor: 'var(--surface-elevated)', minHeight: '84px' }}
        />
      </div>

      {errorMessage && (
        <div role="alert" className="cine-alert cine-alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div role="status" className="cine-alert cine-alert-success">
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
          <span>{successMessage}</span>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', paddingTop: '0.25rem' }}>
        <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          Ratings update the community score immediately.
        </p>

        {isAuthenticated ? (
          <button
            type="submit"
            disabled={isSubmitting}
            className="cine-btn cine-btn-primary"
            style={{ minHeight: '44px', paddingInline: '1.25rem' }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="cine-spin" />
                <span>Saving rating...</span>
              </>
            ) : (
              <span>{existingReview ? 'Update Rating' : 'Submit Rating'}</span>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onRequireAuth && onRequireAuth()}
            className="cine-btn cine-btn-secondary"
            style={{ minHeight: '44px', paddingInline: '1.25rem' }}
          >
            <LogIn size={16} />
            <span>Sign In to Submit Review</span>
          </button>
        )}
      </div>
    </form>
  );
};
