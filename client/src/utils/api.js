const rawBase = (import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '');
const isVercelHosted =
  typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
export const API_BASE_URL = isVercelHosted
  ? '/api'
  : rawBase.startsWith('http') && !rawBase.endsWith('/api')
  ? `${rawBase}/api`
  : rawBase;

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

export const apiDownloadBlob = async (path) => {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'GET',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new CustomEvent('spendwise:unauthorized'));
    }
    const contentType = response.headers.get('content-type') || '';
    const errData = contentType.includes('application/json') ? await response.json() : null;
    throw new ApiError(
      errData?.message || `Download failed (${response.status})`,
      response.status,
      errData?.code || 'DOWNLOAD_ERROR',
      errData?.details || null
    );
  }

  return response.blob();
};
