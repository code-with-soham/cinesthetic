import React from 'react';
import { Star } from 'lucide-react';
import { isValidRating, normalizeToFiveStars, formatRatingScore } from '../../utils/ratings';

interface RatingStarsProps {
  value: number | null | undefined;
  maxScale?: 5 | 10;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<RatingStarsProps['size']>, string> = {
  xs: 'w-3 h-3',
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
  lg: 'w-5 h-5',
};

const GAP_CLASSES: Record<NonNullable<RatingStarsProps['size']>, string> = {
  xs: 'gap-0.5',
  sm: 'gap-0.5',
  md: 'gap-1',
  lg: 'gap-1.5',
};

export const RatingStars: React.FC<RatingStarsProps> = ({
  value,
  maxScale = 5,
  size = 'sm',
  className = '',
}) => {
  const hasValidScore = isValidRating(value, maxScale);
  const normalized = hasValidScore ? normalizeToFiveStars(value, maxScale) : 0;
  const iconClass = SIZE_CLASSES[size];
  const gapClass = GAP_CLASSES[size];

  const ariaLabel = hasValidScore
    ? `Rated ${formatRatingScore(value, maxScale)} out of ${maxScale}`
    : 'Not yet rated';

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={`inline-flex items-center ${gapClass} shrink-0 ${className}`}
    >
      {[0, 1, 2, 3, 4].map((starIndex) => {
        const fillRatio = Math.max(0, Math.min(1, normalized - starIndex));
        const fillPercent = Math.round(fillRatio * 100);

        return (
          <span key={starIndex} className={`relative inline-block ${iconClass} shrink-0`}>
            <Star
              className={`${iconClass} text-zinc-600/55 dark:text-zinc-700 stroke-[1.75]`}
              aria-hidden="true"
            />
            {fillPercent > 0 && (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fillPercent}%` }}
                aria-hidden="true"
              >
                <Star
                  className={`${iconClass} text-[var(--brand-orange)] fill-[var(--brand-orange)] stroke-[1.75]`}
                />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
};
