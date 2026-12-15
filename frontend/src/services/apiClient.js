const AUTH_TOKEN_KEY = 'cinesthetic_auth_token';

const REFRESH_TOKEN_KEY = 'cinesthetic_refresh';
let refreshing = null;

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status = 500, code = 'API_ERROR', details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getAuthToken() {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token, refreshToken) {
  try {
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

export function buildApiUrl(path) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return RAW_BASE_URL ? `${RAW_BASE_URL}${cleanPath}` : cleanPath;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, token } = options;
  const authToken = token !== undefined ? token : getAuthToken();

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
    response = await fetch(buildApiUrl(path), {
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
      !['/api/auth/login', '/api/auth/password/change', '/api/auth/logout'].includes(path)) {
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
