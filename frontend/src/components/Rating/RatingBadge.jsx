import { Star } from 'lucide-react';
import { isValidRating, formatRatingScore, formatRatingCount } from '../../utils/ratings.js';

export const RatingBadge = ({
  value,
  maxScale = 10,
  variant = 'overlay',
  showScale = false,
  count,
  sourceLabel,
  size = 'sm',
  style,
}) => {
  if (!isValidRating(value, maxScale)) {
    return null;
  }

  const formattedScore = formatRatingScore(value, maxScale);
  const countText = typeof count === 'number' && count > 0 ? formatRatingCount(count) : null;
  const ariaLabel = [
    sourceLabel ? `${sourceLabel}:` : 'Rated',
    `${formattedScore} out of ${maxScale}`,
    countText ? `(${countText})` : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (variant === 'overlay') {
    return (
      <span aria-label={ariaLabel} className="cine-rating-badge-overlay" style={style}>
        <Star
          size={10}
          style={{ color: 'var(--brand-orange)', fill: 'var(--brand-orange)', flexShrink: 0 }}
          aria-hidden="true"
        />
        <span>{formattedScore}</span>
        {showScale && <span style={{ color: '#a1a1aa', fontSize: '10px' }}>/{maxScale}</span>}
      </span>
    );
  }

  if (variant === 'detail') {
    return (
      <span
        aria-label={ariaLabel}
        className="cine-rating-badge-detail"
        style={{ fontSize: size === 'md' ? '13px' : '12px', ...style }}
      >
        <Star
          size={14}
          style={{ color: 'var(--brand-orange)', fill: 'var(--brand-orange)', flexShrink: 0 }}
          aria-hidden="true"
        />
        <span>{formattedScore}</span>
        {showScale && <span style={{ color: '#a1a1aa', fontWeight: 400 }}>/ {maxScale}</span>}
        {sourceLabel && (
          <span
            style={{
              fontSize: '10px',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--brand-orange)',
              paddingLeft: '0.35rem',
              borderLeft: '1px solid rgba(255, 61, 0, 0.28)',
            }}
          >
            {sourceLabel}
          </span>
        )}
      </span>
    );
  }

  return (
    <span
      aria-label={ariaLabel}
      className="cine-rating-badge-inline"
      style={{ fontSize: size === 'md' ? '13px' : '12px', ...style }}
    >
      <Star
        size={size === 'md' ? 14 : 12}
        style={{ color: 'var(--brand-orange)', fill: 'var(--brand-orange)', flexShrink: 0 }}
        aria-hidden="true"
      />
      <span>{formattedScore}</span>
      {showScale && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>/{maxScale}</span>}
      {countText && (
        <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '11px' }}>({countText})</span>
      )}
    </span>
  );
};
