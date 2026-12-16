import { apiRequest, browserSessionId, getAuthToken, restoreSession, setAuthToken, withSessionLock } from './apiClient.js';

export const authService = {
  getStoredToken() {
    return getAuthToken();
  },

  async config() {
    return (await apiRequest('/api/auth/config')).data;
  },

  async authenticate(action, body) {
    const session = action === 'verify-otp' || action === 'google';
    const submit = async () => {
      const { data } = await apiRequest('/api/auth/' + action, {
        method: 'POST', token: null, session, body: session ? { ...body, browserSession: true } : body,
      });
      if (data.token) setAuthToken(data.token, data.tokens?.refreshToken, data.browserSession);
      return data;
    };
    return session ? withSessionLock(submit) : submit();
  },

  async logout() {
    const id = browserSessionId();
    const token = getAuthToken();
    const endSession = async () => {
      if (id !== browserSessionId()) return;
      try {
        if (token || id) {
          await apiRequest('/api/auth/logout', {
            method: 'POST', token, session: Boolean(id), body: id ? { browserSession: true } : undefined,
          });
        }
      } catch {
        // Clear the local login marker even when the browser is offline.
      } finally {
        if (id === browserSessionId()) setAuthToken(null);
      }
    };
    return id ? withSessionLock(endSession) : endSession();
  },

  async getCurrentUser() {
    const token = getAuthToken();
    try {
      if (!token) return await restoreSession();
      return (await apiRequest('/api/auth/me', { token })).data;
    } catch (error) {
      if (error.status === 401) {
        if (token && getAuthToken() === token) setAuthToken(null);
        return null;
      }
      throw error;
    }
  },

  async updateProfile(data) {
    return (await apiRequest('/api/auth/profile', { method: 'PUT', body: data })).data;
  },

  async changePassword(data) {
    await apiRequest('/api/auth/password/change', {
      method: 'POST', session: Boolean(browserSessionId()), body: data,
    });
    setAuthToken(null);
  },

  async toggleSavedItem(itemId) {
    const res = await apiRequest(`/api/auth/saved/${encodeURIComponent(itemId)}`, {
      method: 'PUT',
    });
    return res.data.savedItemIds;
  },
};
