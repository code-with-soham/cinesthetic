import { apiRequest } from './apiClient.js';

export function adaptBackendReview(rev) {
  const created = rev.createdAt ? new Date(rev.createdAt) : new Date();
  return {
    id: String(rev._id || rev.id),
    itemId: String(rev.itemId),
    itemType: rev.itemType,
    author: rev.authorName || 'CINESTHETIC Member',
    userId: String(rev.userId),
    rating: Number(rev.rating),
    date: created.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    comment: rev.comment || '',
    verified: true,
    helpfulCount: Number(rev.helpfulCount || 0),
    helpfulByUserIds: Array.isArray(rev.helpfulByUserIds) ? rev.helpfulByUserIds : [],
  };
}

export const reviewService = {
  async getAllReviews() {
    const res = await apiRequest('/api/reviews');
    return (res.data || []).map(adaptBackendReview);
  },

  async submitReview({ itemId, itemType, rating, comment }) {
    const res = await apiRequest('/api/reviews', {
      method: 'POST',
      body: { itemId, itemType, rating, comment },
    });
    return adaptBackendReview(res.data);
  },

  async toggleHelpful(reviewId) {
    const res = await apiRequest(`/api/reviews/${encodeURIComponent(reviewId)}/helpful`, {
      method: 'POST',
    });
    return adaptBackendReview(res.data);
  },
};
