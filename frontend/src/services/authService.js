import { apiRequest, getAuthToken, setAuthToken } from './apiClient.js';

export const authService = {
  getStoredToken() {
    return getAuthToken();
  },

  async config() {
    return (await apiRequest('/api/auth/config')).data;
  },

  async authenticate(action, body) {
    const { data } = await apiRequest('/api/auth/' + action, { method: 'POST', body });
    if (data.token) setAuthToken(data.token, data.tokens?.refreshToken);
    return data;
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
    } catch (error) {
      if (error.status === 401) setAuthToken(null);
      return null;
    }
  },

  async updateProfile(data) {
    return (await apiRequest('/api/auth/profile', { method: 'PUT', body: data })).data;
  },

  async changePassword(data) {
    await apiRequest('/api/auth/password/change', { method: 'POST', body: data });
    setAuthToken(null);
  },

  async toggleSavedItem(itemId) {
    const res = await apiRequest(`/api/auth/saved/${encodeURIComponent(itemId)}`, {
      method: 'PUT',
    });
    return res.data.savedItemIds;
  },
};
