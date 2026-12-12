const rawBase = import.meta.env.VITE_API_URL || '/api';
export const API_BASE_URL = rawBase.replace(/\/$/, '');

const TOKEN_KEY = 'spendwise_auth_token';

export const getStoredToken = () => {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '';
};

export const setStoredToken = (token, rememberMe = true) => {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  if (!token) return;
  if (rememberMe) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
};

export const clearStoredToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
};

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const apiRequest = async (path, options = {}) => {
  const { method = 'GET', body, headers = {}, skipAuth = false } = options;
  const token = skipAuth ? '' : getStoredToken();

  const requestHeaders = {
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) {
      window.dispatchEvent(new CustomEvent('spendwise:unauthorized'));
    }
    throw new ApiError(
      data?.message || `Request failed (${response.status})`,
      response.status,
      data?.code || 'API_ERROR',
      data?.details || null
    );
  }

  return data;
};
