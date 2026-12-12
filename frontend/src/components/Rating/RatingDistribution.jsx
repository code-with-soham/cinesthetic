import { Star } from 'lucide-react';

export const RatingDistribution = ({ distribution, totalCount }) => {
  if (totalCount === 0) {
    return (
      <div
        style={{
          borderRadius: 'var(--radius-button)',
          backgroundColor: 'var(--surface-elevated)',
          border: '1px solid var(--border-subtle)',
          padding: '1rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          minHeight: '116px',
        }}
      >
        <p style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Rating Breakdown</p>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '0.25rem', lineHeight: 1.55 }}>
          Star distribution appears once members submit community ratings for this title.
        </p>
      </div>
    );
  }

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
      role="list"
      aria-label="Community star rating distribution"
    >
      {distribution.map((bucket) => (
        <div key={bucket.star} role="listitem" className="cine-dist-row">
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '0.25rem',
              color: 'var(--text-secondary)',
            }}
          >
            <span>{bucket.star}</span>
            <Star
              size={12}
              style={{ color: 'var(--brand-orange)', fill: 'var(--brand-orange)', flexShrink: 0 }}
              aria-hidden="true"
            />
          </span>

          <div className="cine-dist-track" aria-hidden="true">
            <div className="cine-dist-fill" style={{ width: `${bucket.percentage}%` }} />
          </div>

          <span style={{ textAlign: 'right', fontSize: '11px', color: 'var(--text-muted)' }}>
            {bucket.percentage}%
          </span>
        </div>
      ))}
    </div>
  );
};
