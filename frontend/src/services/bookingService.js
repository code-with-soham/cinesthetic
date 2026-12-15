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

  async checkGateway() {
    await apiRequest('/api/payments/config');
  },

  async createOrder(bookingId) {
    return (await apiRequest('/api/payments/order', { method: 'POST', body: { bookingId } })).data;
  },

  async syncPayment(bookingId) {
    return (await apiRequest('/api/payments/sync', { method: 'POST', body: { bookingId } })).data;
  },

  async processPayment(bookingId, proof) {
    const res = await apiRequest('/api/payments/process', {
      method: 'POST',
      body: { bookingId, ...proof },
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
