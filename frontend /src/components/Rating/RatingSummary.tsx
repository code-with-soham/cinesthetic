import React from 'react';
import {
  CommunityRatingSummary,
  formatRatingScore,
  formatRatingCount,
  isValidRating,
} from '../../utils/ratings';
import { ExternalRatingSource } from '../../types';
import { RatingStars } from './RatingStars';
import { RatingDistribution } from './RatingDistribution';

interface RatingSummaryProps {
  community: CommunityRatingSummary;
  tmdbRating?: ExternalRatingSource;
  externalRating?: number;
  externalVoteCount?: number;
  externalSource?: string;
  isLoading?: boolean;
}

export const RatingSummary: React.FC<RatingSummaryProps> = ({
  community,
  tmdbRating,
  externalRating,
  externalVoteCount,
  externalSource = 'Audience Score',
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading ratings"
        className="p-5 sm:p-6 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] animate-pulse space-y-4"
      >
        <div className="h-5 w-40 rounded-badge bg-[var(--surface-elevated)]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 h-24 rounded-button bg-[var(--surface-elevated)]" />
          <div className="lg:col-span-7 space-y-2.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-2.5 rounded-full bg-[var(--surface-elevated)]" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const hasTmdbRating = Boolean(tmdbRating && isValidRating(tmdbRating.score, tmdbRating.scale || 10));
  const hasExternal = isValidRating(externalRating, 10);

  return (
    <div className="p-5 sm:p-6 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Score Overview (CINESTHETIC Community, TMDB, and IMDb strictly separated) */}
        <div className="lg:col-span-5 space-y-4">
          {/* CINESTHETIC Community Score */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-mono font-medium uppercase tracking-[0.1em] text-[var(--text-muted)] block">
              CINESTHETIC Community
            </span>

            {community.status === 'empty' || community.average === null ? (
              <div className="space-y-1 pt-0.5">
                <div className="flex items-baseline gap-2 font-display tabular-nums">
                  <span className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--text-muted)]">
                    —
                  </span>
                  <span className="text-sm font-mono text-[var(--text-muted)]">/ 5</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  No community ratings yet.
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Be the first to rate this title below.
                </p>
              </div>
            ) : (
              <div className="space-y-2 pt-0.5">
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span className="font-display font-semibold text-4xl sm:text-[42px] leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
                    {formatRatingScore(community.average, 5)}
                  </span>
                  <span className="font-mono text-sm text-[var(--text-muted)] tabular-nums">
                    / 5
                  </span>
                  <RatingStars value={community.average} maxScale={5} size="md" />
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
                  <span className="font-mono text-[var(--text-primary)]">
                    {formatRatingCount(community.count)}
                  </span>
                  {community.status === 'insufficient' && (
                    <>
                      <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                      <span className="text-[var(--text-muted)]">
                        Early rating (fewer than 3 reviews)
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* TMDB Rating (strictly separated from CINESTHETIC Community and IMDb) */}
          {hasTmdbRating && tmdbRating && (
            <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
              <div className="space-y-0.5">
                <span className="text-[10.5px] font-mono uppercase tracking-[0.09em] text-[var(--text-muted)] block">
                  {tmdbRating.label || 'TMDB Rating'}
                </span>
                <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-lg font-semibold text-[var(--text-primary)]">
                    {formatRatingScore(tmdbRating.score, tmdbRating.scale || 10)}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">/ {tmdbRating.scale || 10}</span>
                  {typeof tmdbRating.voteCount === 'number' && tmdbRating.voteCount > 0 && (
                    <span className="text-xs text-[var(--text-muted)] ml-1">
                      · {formatRatingCount(tmdbRating.voteCount, 'vote')}
                    </span>
                  )}
                </div>
              </div>
              <RatingStars value={tmdbRating.score} maxScale={tmdbRating.scale || 10} size="sm" />
            </div>
          )}

          {/* IMDb / External Audience Rating (strictly separated — never merged with community /5 or TMDB) */}
          {hasExternal && (
            <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
              <div className="space-y-0.5">
                <span className="text-[10.5px] font-mono uppercase tracking-[0.09em] text-[var(--text-muted)] block">
                  {externalSource}
                </span>
                <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-lg font-semibold text-[var(--text-primary)]">
                    {formatRatingScore(externalRating, 10)}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">/ 10</span>
                  {typeof externalVoteCount === 'number' && externalVoteCount > 0 && (
                    <span className="text-xs text-[var(--text-muted)] ml-1">
                      · {formatRatingCount(externalVoteCount)}
                    </span>
                  )}
                </div>
              </div>
              <RatingStars value={externalRating} maxScale={10} size="sm" />
            </div>
          )}
        </div>

        {/* Right: Community 5★ → 1★ Distribution */}
        <div className="lg:col-span-7 pt-4 border-t border-[var(--border-subtle)] lg:pt-0 lg:border-t-0 lg:border-l lg:border-[var(--border-subtle)] lg:pl-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-mono font-medium uppercase tracking-[0.1em] text-[var(--text-muted)]">
              Community Distribution
            </span>
            {community.count > 0 && (
              <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                {formatRatingCount(community.count, 'rating')}
              </span>
            )}
          </div>
          <RatingDistribution
            distribution={community.distribution}
            totalCount={community.count}
          />
        </div>
      </div>
    </div>
  );
};
