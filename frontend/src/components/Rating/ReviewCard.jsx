import { ThumbsUp, BadgeCheck } from 'lucide-react';
import { formatRatingScore, getAuthorInitials } from '../../utils/ratings.js';
import { RatingStars } from './RatingStars.jsx';

export const ReviewCard = ({ review, currentUserId, onToggleHelpful }) => {
  const initials = getAuthorInitials(review.author);
  const helpfulCount = review.helpfulCount || 0;
  const hasMarkedHelpful = Boolean(review.helpfulBy?.includes(currentUserId));
  const isOwnReview = Boolean(review.userId && review.userId === currentUserId);

  return (
    <article
      className="cine-card"
      style={{
        padding: '1.375rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '1rem',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
            <div
              aria-hidden="true"
              className="type-meta"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-circle)',
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                fontWeight: 500,
                color: 'var(--brand-orange)',
                flexShrink: 0,
              }}
            >
              {initials}
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexWrap: 'wrap' }}>
                <h4 className="cine-truncate" style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                  {review.author}
                </h4>
                {isOwnReview && (
                  <span className="cine-badge cine-badge-orange" style={{ textTransform: 'none', letterSpacing: 0 }}>
                    You
                  </span>
                )}
              </div>

              <div
                className="type-meta"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  flexWrap: 'wrap',
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  marginTop: '2px',
                }}
              >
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
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-secondary)' }}>
                      <BadgeCheck size={12} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
                      Verified
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0, paddingTop: '2px' }}>
            <RatingStars value={review.rating} maxScale={5} size="xs" />
            <span
              className="type-meta"
              style={{
                padding: '2px 8px',
                borderRadius: 'var(--radius-badge)',
                backgroundColor: 'var(--surface-elevated)',
                border: '1px solid var(--border-subtle)',
                fontSize: '12px',
                fontWeight: 500,
                color: 'var(--text-primary)',
              }}
            >
              {formatRatingScore(review.rating, 5)}
            </span>
          </div>
        </div>

        {review.comment.trim() ? (
          <p className="type-editorial-quote" style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            “{review.comment}”
          </p>
        ) : (
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
            Submitted a star rating without a written review.
          </p>
        )}
      </div>

      <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <button
          type="button"
          onClick={() => onToggleHelpful(review.id)}
          aria-pressed={hasMarkedHelpful}
          className={`cine-btn ${hasMarkedHelpful ? 'cine-badge-orange' : 'cine-btn-ghost'}`}
          style={{ minHeight: '34px', padding: '0.375rem 0.625rem', fontSize: '12px', borderRadius: 'var(--radius-button)' }}
        >
          <ThumbsUp size={14} fill={hasMarkedHelpful ? 'currentColor' : 'none'} />
          <span>Helpful</span>
          {helpfulCount > 0 && (
            <span className="type-meta" style={{ fontSize: '11px' }}>
              ({helpfulCount})
            </span>
          )}
        </button>
      </div>
    </article>
  );
};
