import React from 'react';
import { Star } from 'lucide-react';
import { RatingBucket } from '../../utils/ratings';

interface RatingDistributionProps {
  distribution: RatingBucket[];
  totalCount: number;
}

export const RatingDistribution: React.FC<RatingDistributionProps> = ({
  distribution,
  totalCount,
}) => {
  if (totalCount === 0) {
    return (
      <div className="rounded-button bg-[var(--surface-elevated)]/60 border border-[var(--border-subtle)] px-4 py-4 flex flex-col justify-center min-h-[116px]">
        <p className="text-xs font-medium text-[var(--text-secondary)]">
          Rating Breakdown
        </p>
        <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
          Star distribution appears once members submit community ratings for this title.
        </p>
      </div>
    );
  }

  return (
    <div
      className="space-y-2"
      role="list"
      aria-label="Community star rating distribution"
    >
      {distribution.map((bucket) => (
        <div
          key={bucket.star}
          role="listitem"
          className="grid grid-cols-[2.25rem_1fr_3rem] items-center gap-2.5 text-xs font-mono tabular-nums"
        >
          <span className="inline-flex items-center justify-end gap-1 text-[var(--text-secondary)]">
            <span>{bucket.star}</span>
            <Star
              className="w-3 h-3 text-[var(--brand-orange)] fill-[var(--brand-orange)] shrink-0"
              aria-hidden="true"
            />
          </span>

          <div
            className="h-2 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] overflow-hidden"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-[var(--brand-orange)] transition-all duration-300 ease-out"
              style={{ width: `${bucket.percentage}%` }}
            />
          </div>

          <span className="text-right text-[11px] text-[var(--text-muted)]">
            {bucket.percentage}%
          </span>
        </div>
      ))}
    </div>
  );
};
