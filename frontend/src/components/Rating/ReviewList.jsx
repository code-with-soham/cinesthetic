import { useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { sortReviews } from '../../utils/ratings.js';
import { ReviewCard } from './ReviewCard.jsx';

export const ReviewList = ({ reviews, currentUserId, onToggleHelpful }) => {
  const [sortMode, setSortMode] = useState('newest');
  const sortedReviews = sortReviews(reviews, sortMode);

  const sortOptions = [
    { id: 'newest', label: 'Recent' },
    { id: 'highest', label: 'Highest' },
    { id: 'helpful', label: 'Helpful' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
        <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.1rem', color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
          Community Reviews{reviews.length > 0 ? ` (${reviews.length})` : ''}
        </h3>

        {reviews.length >= 2 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }} role="group" aria-label="Sort reviews">
            {sortOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setSortMode(option.id)}
                aria-pressed={sortMode === option.id}
                className={`cine-filter-chip ${sortMode === option.id ? 'cine-filter-chip--selected' : ''}`}
                style={{ minHeight: '34px' }}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {sortedReviews.length === 0 ? (
        <div className="cine-empty-box">
          <MessageSquare size={24} style={{ color: 'var(--text-muted)', opacity: 0.6 }} />
          <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
            No community reviews yet
          </p>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '28rem' }}>
            Watched this title or attended the event? Share your star rating and brief thoughts above.
          </p>
        </div>
      ) : (
        <div className="cine-review-grid">
          {sortedReviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              currentUserId={currentUserId}
              onToggleHelpful={onToggleHelpful}
            />
          ))}
        </div>
      )}
    </div>
  );
};
