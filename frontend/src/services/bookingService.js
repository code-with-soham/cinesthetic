import { apiRequest } from './apiClient.js';

export const bookingService = {
  async getShowSeats(showId) {
    const res = await apiRequest(`/api/shows/${encodeURIComponent(showId)}/seats`);
    return res.data || [];
  },

  async holdSeats(showId, seatIds) {
    const res = await apiRequest('/api/inventory/hold', {
      method: 'POST',
      body: { showId, seatIds },
    });
    return res.data;
  },

  async releaseSeats(showId, seatIds) {
    const res = await apiRequest('/api/inventory/release', {
      method: 'POST',
      body: { showId, seatIds },
    });
    return res.data;
  },

  async createBooking(payload) {
    const res = await apiRequest('/api/bookings', {
      method: 'POST',
      body: payload,
    });
    return res.data;
  },

  async processPayment(bookingId, method) {
    const res = await apiRequest('/api/payments/process', {
      method: 'POST',
      body: { bookingId, method },
    });
    return res.data;
  },

  async getMyBookings() {
    const res = await apiRequest('/api/bookings/my');
    return res.data || [];
  },

  async cancelBooking(bookingId) {
    const res = await apiRequest(`/api/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: 'PATCH',
    });
    return res.data;
  },
};
