import { useBooking } from '../../context/BookingContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { computeCommunitySummary } from '../../utils/ratings.js';
import { RatingSummary } from './RatingSummary.jsx';
import { RatingInput } from './RatingInput.jsx';
import { ReviewList } from './ReviewList.jsx';

export const RatingSection = ({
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
  const { currentUser, isAuthenticated, openAuthModal } = useAuth();

  const reviews = getItemReviews(itemId);
  const community = computeCommunitySummary(reviews);
  const actorId = currentUser?._id || 'guest-viewer';
  const actorName = currentUser?.fullName || 'Guest Viewer';
  const existingReview = reviews.find((r) => r.userId === actorId);

  const handleSubmit = (rating, comment) => {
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

  const handleToggleHelpful = (reviewId) => {
    if (!isAuthenticated) {
      openAuthModal('user');
      return;
    }
    toggleReviewHelpful(itemId, reviewId, actorId);
  };

  return (
    <section
      id="ratings-reviews-section"
      aria-labelledby="ratings-section-heading"
      style={{ display: 'flex', flexDirection: 'column', gap: '1.375rem' }}
    >
      <div className="cine-section-eyebrow">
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
        isAuthenticated={isAuthenticated}
        onRequireAuth={() => openAuthModal('user')}
        onSubmit={handleSubmit}
      />

      <ReviewList
        reviews={reviews}
        currentUserId={actorId}
        onToggleHelpful={handleToggleHelpful}
      />
    </section>
  );
};
