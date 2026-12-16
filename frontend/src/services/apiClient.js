const AUTH_TOKEN_KEY = 'cinesthetic_auth_token';

const REFRESH_TOKEN_KEY = 'cinesthetic_refresh';
export const SESSION_KEY = 'cinesthetic_browser_session';
let browserToken = null;
let refreshing = null;

const RAW_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status = 500, code = 'API_ERROR', details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function browserSessionId() {
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function getAuthToken() {
  if (browserToken) return browserToken;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token, refreshToken, browserSession = false) {
  browserToken = browserSession ? token : null;
  try {
    // Only a non-secret login marker survives a browser restart for customers.
    if (browserSession) {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
      window.localStorage.setItem(SESSION_KEY, crypto.randomUUID());
      return;
    }
    window.localStorage.removeItem(SESSION_KEY);
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
      if (refreshToken) window.sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      else window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

// The server rotates the cookie on every refresh. Serialize rotations across tabs.
export function withSessionLock(work) {
  const locks = window.navigator?.locks;
  return locks ? locks.request('cinesthetic-session', work) : work();
}

export function restoreSession() {
  const id = browserSessionId();
  if (!id) return Promise.resolve(null);
  refreshing ??= withSessionLock(async () => {
    if (browserSessionId() !== id) return null;
    try {
      const { data } = await apiRequest('/api/auth/refresh', {
        method: 'POST', token: null, session: true, body: { browserSession: true },
      });
      if (browserSessionId() !== id) return null;
      browserToken = data.token;
      return data.user;
    } catch (error) {
      if (error.status === 401 && browserSessionId() === id) {
        setAuthToken(null);
        window.dispatchEvent(new Event('cinesthetic-session-ended'));
      }
      throw error;
    }
  }).finally(() => { refreshing = null; });
  return refreshing;
}

export function buildApiUrl(path) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return RAW_BASE_URL ? `${RAW_BASE_URL}${cleanPath}` : cleanPath;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, token } = options;
  const authToken = token !== undefined ? token : getAuthToken();
  const sessionId = authToken && browserSessionId();

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (authToken) {
    requestHeaders.Authorization = `Bearer ${authToken}`;
  }

  let response;
  try {
    const url = options.session && import.meta.env?.SESSION_PROXY ? path : buildApiUrl(path);
    response = await fetch(url, {
      credentials: options.session ? 'include' : 'same-origin',
      method,
      headers: requestHeaders,
      body:
        body !== undefined
          ? body instanceof FormData
            ? body
            : JSON.stringify(body)
          : undefined,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the CINESTHETIC backend server. Ensure the API server is running.',
      0,
      'NETWORK_ERROR'
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (response.status === 401 && authToken && !options.retried &&
      !['/api/auth/login', '/api/auth/logout'].includes(path) &&
      (path !== '/api/auth/password/change' || payload?.code === 'AUTH_REQUIRED') &&
      sessionId === browserSessionId()) {
    if (sessionId) {
      // A concurrent request may already have renewed this access token.
      if (getAuthToken() === authToken) await restoreSession();
      if (browserToken && sessionId === browserSessionId()) {
        return apiRequest(path, { ...options, token: browserToken, retried: true });
      }
    } else {
      // Admin and older clients keep the existing tab-scoped refresh flow.
      let refreshToken;
      try { refreshToken = window.sessionStorage.getItem(REFRESH_TOKEN_KEY); } catch {}
      if (refreshToken && getAuthToken() === authToken) {
        refreshing ??= apiRequest('/api/auth/refresh', {
          method: 'POST', token: null, body: { refreshToken },
        }).then(({ data }) => {
          if (getAuthToken() === authToken) setAuthToken(data.accessToken, data.refreshToken);
        }).finally(() => { refreshing = null; });
        await refreshing;
        if (getAuthToken()) return apiRequest(path, { ...options, token: getAuthToken(), retried: true });
      }
    }
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.message || `Request failed with status ${response.status}`,
      response.status,
      payload?.code || 'API_ERROR',
      payload
    );
  }

  return payload;
}
