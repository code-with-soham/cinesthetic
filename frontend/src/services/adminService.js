import { apiRequest } from './apiClient.js';

export const adminService = {
  async getVenues() {
    const res = await apiRequest('/api/getVenues');
    return res.data || [];
  },

  async createVenue(data) {
    const res = await apiRequest('/api/createVenues', { method: 'POST', body: data });
    return res.data;
  },

  async updateVenue(id, data) {
    const res = await apiRequest(`/api/updateVenues/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: data,
    });
    return res.data;
  },

  async deleteVenue(id) {
    const res = await apiRequest(`/api/deleteVenues/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  async getHalls() {
    const res = await apiRequest('/api/halls');
    return res.data || [];
  },

  async createHall(venueId, data) {
    const res = await apiRequest(`/api/venues/${encodeURIComponent(venueId)}/halls`, {
      method: 'POST',
      body: data,
    });
    return res.data;
  },

  async updateHall(hallId, data) {
    const res = await apiRequest(`/api/halls/${encodeURIComponent(hallId)}`, {
      method: 'PUT',
      body: data,
    });
    return res.data;
  },

  async getHallSeats(hallId) {
    const res = await apiRequest(`/api/halls/${encodeURIComponent(hallId)}/seats`);
    return res.data || [];
  },

  async generateHallSeats(hallId, premiumRows = []) {
    const res = await apiRequest(`/api/halls/${encodeURIComponent(hallId)}/seats/generate`, {
      method: 'POST',
      body: { premiumRows },
    });
    return res.data || [];
  },

  async getEvents() {
    const res = await apiRequest('/api/getEvents?limit=150');
    return res.data?.events || [];
  },

  async createEvent(data) {
    const res = await apiRequest('/api/createEvents', { method: 'POST', body: data });
    return res.data;
  },

  async updateEvent(id, data) {
    const res = await apiRequest(`/api/updateEvents/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: data,
    });
    return res.data;
  },

  async deleteEvent(id) {
    const res = await apiRequest(`/api/deleteEvents/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  async getShows() {
    const res = await apiRequest('/api/shows');
    return res.data || [];
  },

  async createShow(data) {
    const res = await apiRequest('/api/shows', { method: 'POST', body: data });
    return res.data;
  },

  async updateShow(id, data) {
    const res = await apiRequest(`/api/shows/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: data,
    });
    return res.data;
  },

  async cancelShow(id) {
    const res = await apiRequest(`/api/shows/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  async generateShowInventory(showId) {
    const res = await apiRequest(`/api/shows/${encodeURIComponent(showId)}/inventory/generate`, {
      method: 'POST',
    });
    return res.data || [];
  },

  async getAllBookings() {
    const res = await apiRequest('/api/bookings');
    return res.data || [];
  },

  async getAllPayments() {
    const res = await apiRequest('/api/payments');
    return res.data || [];
  },

  async getAllUsers() {
    const res = await apiRequest('/api/auth/users');
    return res.data || [];
  },

  async updateUserRole(userId, role) {
    const res = await apiRequest(`/api/auth/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      body: { role },
    });
    return res.data;
  },
};
