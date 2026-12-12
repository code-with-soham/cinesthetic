import { apiRequest, getAuthToken, setAuthToken } from './apiClient.js';

export const authService = {
  getStoredToken() {
    return getAuthToken();
  },

  async login(email, password) {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    const { user, token } = res.data;
    setAuthToken(token);
    return { user, token };
  },

  async register({ fullName, email, password, phone }) {
    const res = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { fullName, email, password, phone },
    });
    const { user, token } = res.data;
    setAuthToken(token);
    return { user, token };
  },

  async logout() {
    const token = getAuthToken();
    try {
      if (token) {
        await apiRequest('/api/auth/logout', { method: 'POST', token });
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      setAuthToken(null);
    }
  },

  async getCurrentUser() {
    const token = getAuthToken();
    if (!token) return null;
    try {
      const res = await apiRequest('/api/auth/me', { token });
      return res.data;
    } catch {
      setAuthToken(null);
      return null;
    }
  },

  async toggleSavedItem(itemId) {
    const res = await apiRequest(`/api/auth/saved/${encodeURIComponent(itemId)}`, {
      method: 'PUT',
    });
    return res.data.savedItemIds;
  },
};
