import React, { useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { Review } from '../../types';
import { ReviewSortMode, sortReviews } from '../../utils/ratings';
import { ReviewCard } from './ReviewCard';

interface ReviewListProps {
  reviews: Review[];
  currentUserId: string;
  onToggleHelpful: (reviewId: string) => void;
}

export const ReviewList: React.FC<ReviewListProps> = ({
  reviews,
  currentUserId,
  onToggleHelpful,
}) => {
  const [sortMode, setSortMode] = useState<ReviewSortMode>('newest');
  const sortedReviews = sortReviews(reviews, sortMode);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display font-medium text-base sm:text-lg tracking-[-0.015em] text-[var(--text-primary)] tabular-nums">
          Community Reviews{reviews.length > 0 ? ` (${reviews.length})` : ''}
        </h3>

        {reviews.length >= 2 && (
          <div className="flex items-center gap-1.5" role="group" aria-label="Sort reviews">
            {(
              [
                { id: 'newest', label: 'Recent' },
                { id: 'highest', label: 'Highest' },
                { id: 'helpful', label: 'Helpful' },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setSortMode(option.id)}
                aria-pressed={sortMode === option.id}
                className={`px-2.5 py-1.5 min-h-[34px] rounded-button text-xs font-medium transition-colors cursor-pointer ${
                  sortMode === option.id
                    ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {sortedReviews.length === 0 ? (
        <div className="p-6 sm:p-8 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] text-center space-y-2">
          <MessageSquare className="w-6 h-6 mx-auto text-[var(--text-muted)] opacity-60" />
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            No community reviews yet
          </p>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            Watched this title or attended the event? Share your star rating and brief thoughts above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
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
