import React from 'react';
import { useBooking } from '../../context/BookingContext';
import { useAuth } from '../../context/AuthContext';
import { computeCommunitySummary } from '../../utils/ratings';
import { ExternalRatingSource } from '../../types';
import { RatingSummary } from './RatingSummary';
import { RatingInput } from './RatingInput';
import { ReviewList } from './ReviewList';

interface RatingSectionProps {
  itemId: string;
  itemType: 'movie' | 'event';
  itemTitle: string;
  sectionIndex?: string;
  tmdbRating?: ExternalRatingSource;
  externalRating?: number;
  externalVoteCount?: number;
  externalSource?: string;
}

export const RatingSection: React.FC<RatingSectionProps> = ({
  itemId,
  itemType,
  itemTitle,
  sectionIndex = '02',
  tmdbRating,
  externalRating,
  externalVoteCount,
  externalSource,
}) => {
  const { getItemReviews, submitReview, toggleReviewHelpful } = useBooking();
  const { currentUser } = useAuth();

  const reviews = getItemReviews(itemId);
  const community = computeCommunitySummary(reviews);
  const actorId = currentUser?._id || 'guest-viewer';
  const actorName = currentUser?.fullName || 'Guest Viewer';
  const existingReview = reviews.find((r) => r.userId === actorId);

  const handleSubmit = (rating: number, comment: string) => {
    return submitReview({
      itemId,
      itemType,
      rating,
      comment,
      userId: actorId,
      author: actorName,
      verified: Boolean(currentUser),
    });
  };

  return (
    <section
      id="ratings-reviews-section"
      aria-labelledby="ratings-section-heading"
      className="space-y-5 sm:space-y-6"
    >
      <div className="flex items-center gap-2 font-mono text-[11px] font-medium text-[var(--brand-orange)] tracking-[0.12em] uppercase tabular-nums">
        <span>{sectionIndex}</span>
        <span>/</span>
        <h2 id="ratings-section-heading">Ratings &amp; Audience Reviews</h2>
      </div>

      <RatingSummary
        community={community}
        tmdbRating={tmdbRating}
        externalRating={externalRating}
        externalVoteCount={externalVoteCount}
        externalSource={externalSource}
      />

      <RatingInput
        itemType={itemType}
        itemTitle={itemTitle}
        authorLabel={actorName}
        existingReview={existingReview}
        onSubmit={handleSubmit}
      />

      <ReviewList
        reviews={reviews}
        currentUserId={actorId}
        onToggleHelpful={(reviewId) => toggleReviewHelpful(itemId, reviewId, actorId)}
      />
    </section>
  );
};
