import React from 'react';
import { Star } from 'lucide-react';
import { isValidRating, formatRatingScore, formatRatingCount } from '../../utils/ratings';

interface RatingBadgeProps {
  value: number | null | undefined;
  maxScale?: 5 | 10;
  variant?: 'overlay' | 'inline' | 'detail';
  showScale?: boolean;
  count?: number;
  sourceLabel?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const RatingBadge: React.FC<RatingBadgeProps> = ({
  value,
  maxScale = 10,
  variant = 'overlay',
  showScale = false,
  count,
  sourceLabel,
  size = 'sm',
  className = '',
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
      <span
        aria-label={ariaLabel}
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-badge bg-black/75 backdrop-blur-sm border border-white/12 text-zinc-50 font-mono text-[11px] font-medium leading-none tabular-nums shadow-sm ${className}`}
      >
        <Star
          className="w-2.5 h-2.5 text-[var(--brand-orange)] fill-[var(--brand-orange)] shrink-0"
          aria-hidden="true"
        />
        <span>{formattedScore}</span>
        {showScale && <span className="text-zinc-400 text-[10px]">/{maxScale}</span>}
      </span>
    );
  }

  if (variant === 'detail') {
    return (
      <span
        aria-label={ariaLabel}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-badge bg-[var(--brand-orange)]/15 border border-[var(--brand-orange)]/35 text-zinc-50 font-mono font-medium tabular-nums ${
          size === 'md' ? 'text-[13px]' : 'text-xs'
        } ${className}`}
      >
        <Star
          className="w-3.5 h-3.5 text-[var(--brand-orange)] fill-[var(--brand-orange)] shrink-0"
          aria-hidden="true"
        />
        <span>{formattedScore}</span>
        {showScale && <span className="text-zinc-400 font-normal">/ {maxScale}</span>}
        {sourceLabel && (
          <span className="text-[10px] uppercase tracking-[0.06em] text-[var(--brand-orange)] pl-1 border-l border-[var(--brand-orange)]/25">
            {sourceLabel}
          </span>
        )}
      </span>
    );
  }

  // variant === 'inline'
  return (
    <span
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 font-mono font-medium tabular-nums ${
        size === 'md' ? 'text-[13px]' : 'text-xs'
      } ${className}`}
    >
      <Star
        className={`${size === 'md' ? 'w-3.5 h-3.5' : 'w-3 h-3'} text-[var(--brand-orange)] fill-[var(--brand-orange)] shrink-0`}
        aria-hidden="true"
      />
      <span className="text-current">{formattedScore}</span>
      {showScale && <span className="text-[var(--text-muted)] font-normal">/{maxScale}</span>}
      {countText && (
        <span className="text-[var(--text-muted)] font-normal text-[11px]">({countText})</span>
      )}
    </span>
  );
};
