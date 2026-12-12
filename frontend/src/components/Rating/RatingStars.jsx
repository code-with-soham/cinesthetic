import { Star } from 'lucide-react';
import { isValidRating, normalizeToFiveStars, formatRatingScore } from '../../utils/ratings.js';

const ICON_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
};

const GAP_SIZES = {
  xs: '2px',
  sm: '2px',
  md: '4px',
  lg: '6px',
};

export const RatingStars = ({ value, maxScale = 5, size = 'sm' }) => {
  const hasValidScore = isValidRating(value, maxScale);
  const normalized = hasValidScore ? normalizeToFiveStars(value, maxScale) : 0;
  const iconPx = ICON_SIZES[size] || ICON_SIZES.sm;
  const gapPx = GAP_SIZES[size] || GAP_SIZES.sm;

  const ariaLabel = hasValidScore
    ? `Rated ${formatRatingScore(value, maxScale)} out of ${maxScale}`
    : 'Not yet rated';

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      style={{ display: 'inline-flex', alignItems: 'center', gap: gapPx, flexShrink: 0 }}
    >
      {[0, 1, 2, 3, 4].map((starIndex) => {
        const fillRatio = Math.max(0, Math.min(1, normalized - starIndex));
        const fillPercent = Math.round(fillRatio * 100);

        return (
          <span
            key={starIndex}
            style={{ position: 'relative', display: 'inline-block', width: iconPx, height: iconPx, flexShrink: 0 }}
          >
            <Star size={iconPx} style={{ color: 'rgba(113, 113, 122, 0.55)' }} strokeWidth={1.75} aria-hidden="true" />
            {fillPercent > 0 && (
              <span
                style={{ position: 'absolute', inset: 0, overflow: 'hidden', width: `${fillPercent}%` }}
                aria-hidden="true"
              >
                <Star
                  size={iconPx}
                  style={{ color: 'var(--brand-orange)', fill: 'var(--brand-orange)' }}
                  strokeWidth={1.75}
                />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
};
