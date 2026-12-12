import { formatRatingScore, formatRatingCount, isValidRating } from '../../utils/ratings.js';
import { RatingStars } from './RatingStars.jsx';
import { RatingDistribution } from './RatingDistribution.jsx';

export const RatingSummary = ({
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
        className="cine-card cine-pulse"
        style={{ padding: '1.375rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
      >
        <div style={{ height: '20px', width: '160px', borderRadius: 'var(--radius-badge)', backgroundColor: 'var(--surface-elevated)' }} />
        <div className="cine-rating-summary-grid">
          <div style={{ height: '96px', borderRadius: 'var(--radius-button)', backgroundColor: 'var(--surface-elevated)' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} style={{ height: '10px', borderRadius: '999px', backgroundColor: 'var(--surface-elevated)' }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const hasTmdbRating = Boolean(tmdbRating && isValidRating(tmdbRating.score, tmdbRating.scale || 10));
  const hasExternal = isValidRating(externalRating, 10);

  return (
    <div className="cine-card" style={{ padding: '1.375rem' }}>
      <div className="cine-rating-summary-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <span
              className="type-meta"
              style={{
                fontSize: '11px',
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'var(--text-muted)',
              }}
            >
              CINESTHETIC Community
            </span>

            {community.status === 'empty' || community.average === null ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', paddingTop: '2px' }}>
                <div className="font-display" style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', fontVariantNumeric: 'tabular-nums' }}>
                  <span style={{ fontSize: '2rem', fontWeight: 600, letterSpacing: '-0.03em', color: 'var(--text-muted)' }}>
                    —
                  </span>
                  <span className="type-meta" style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>/ 5</span>
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>No community ratings yet.</p>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Be the first to rate this title below.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingTop: '2px' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.625rem', flexWrap: 'wrap' }}>
                  <span
                    className="font-display"
                    style={{
                      fontWeight: 600,
                      fontSize: '2.5rem',
                      lineHeight: 1,
                      letterSpacing: '-0.03em',
                      color: 'var(--text-primary)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatRatingScore(community.average, 5)}
                  </span>
                  <span className="type-meta" style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                    / 5
                  </span>
                  <RatingStars value={community.average} maxScale={5} size="md" />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.25rem 0.5rem', fontSize: '12px', color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                  <span className="type-meta" style={{ color: 'var(--text-primary)' }}>
                    {formatRatingCount(community.count)}
                  </span>
                  {community.status === 'insufficient' && (
                    <>
                      <span style={{ color: 'var(--text-muted)' }} aria-hidden="true">·</span>
                      <span style={{ color: 'var(--text-muted)' }}>Early rating (fewer than 3 reviews)</span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {hasTmdbRating && tmdbRating && (
            <div
              style={{
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span className="type-meta" style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--text-muted)' }}>
                  {tmdbRating.label || 'TMDB Rating'}
                </span>
                <div className="type-meta" style={{ display: 'flex', alignItems: 'baseline', gap: '0.375rem' }}>
                  <span style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {formatRatingScore(tmdbRating.score, tmdbRating.scale || 10)}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>/ {tmdbRating.scale || 10}</span>
                  {typeof tmdbRating.voteCount === 'number' && tmdbRating.voteCount > 0 && (
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '0.25rem' }}>
                      · {formatRatingCount(tmdbRating.voteCount, 'vote')}
                    </span>
                  )}
                </div>
              </div>
              <RatingStars value={tmdbRating.score} maxScale={tmdbRating.scale || 10} size="sm" />
            </div>
          )}

          {hasExternal && (
            <div
              style={{
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span className="type-meta" style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--text-muted)' }}>
                  {externalSource}
                </span>
                <div className="type-meta" style={{ display: 'flex', alignItems: 'baseline', gap: '0.375rem' }}>
                  <span style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {formatRatingScore(externalRating, 10)}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>/ 10</span>
                  {typeof externalVoteCount === 'number' && externalVoteCount > 0 && (
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '0.25rem' }}>
                      · {formatRatingCount(externalVoteCount)}
                    </span>
                  )}
                </div>
              </div>
              <RatingStars value={externalRating} maxScale={10} size="sm" />
            </div>
          )}
        </div>

        <div className="cine-rating-dist-col">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <span className="type-meta" style={{ fontSize: '11px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
              Community Distribution
            </span>
            {community.count > 0 && (
              <span className="type-meta" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {formatRatingCount(community.count, 'rating')}
              </span>
            )}
          </div>
          <RatingDistribution distribution={community.distribution} totalCount={community.count} />
        </div>
      </div>
    </div>
  );
};
