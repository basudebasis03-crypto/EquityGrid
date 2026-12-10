import axios from 'axios';
import { tokenStorage } from './tokenStorage.js';

/**
 * Normalizes VITE_API_URL so trailing slashes never create `//auth/login`,
 * and bare backend origins (e.g. `https://my-api.onrender.com`) resolve to `/api/v1`.
 */
export function normalizeApiBaseUrl(rawUrl) {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!cleaned) return '/api/v1';

  if (/^https?:\/\//i.test(cleaned)) {
    if (/\/api(\/v\d+)?$/i.test(cleaned)) {
      return cleaned;
    }
    return `${cleaned}/api/v1`;
  }

  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

function readCookie(name) {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 90000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (typeof config.headers?.delete === 'function') {
      config.headers.delete('Content-Type');
    } else if (config.headers) {
      delete config.headers['Content-Type'];
    }
  }

  const accessToken = tokenStorage.getAccessToken();
  if (accessToken && !config.headers?.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  const urlStr = String(config.url || '');
  if (urlStr.includes('/auth/session')) {
    const refreshToken = tokenStorage.getRefreshToken();
    if (refreshToken) {
      config.headers['X-Refresh-Token'] = refreshToken;
    }
  }

  const method = (config.method || 'get').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = readCookie('eg_csrf_token') || tokenStorage.getCsrfToken();
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf;
    }
  }
  return config;
});

let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => {
    // Detect accidental Vercel SPA HTML fallback if VITE_API_URL was missing or misconfigured
    if (typeof response.data === 'string' && /<!doctype\s+html/i.test(response.data)) {
      const err = new Error(
        'API request returned HTML instead of JSON. Set VITE_API_URL on Vercel to your Render backend URL and redeploy.'
      );
      err.status = 502;
      err.code = 'MISCONFIGURED_API_URL';
      throw err;
    }

    const payload = response.data?.data;
    if (payload && typeof payload === 'object') {
      if (payload.accessToken || payload.refreshToken || payload.csrfToken) {
        tokenStorage.setTokens({
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
          csrfToken: payload.csrfToken,
        });
      }
    }
    return response;
  },
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    if (
      status === 401 &&
      original &&
      !original._retry &&
      !String(original.url || '').includes('/auth/login') &&
      !String(original.url || '').includes('/auth/register') &&
      !String(original.url || '').includes('/auth/refresh') &&
      !String(original.url || '').includes('/auth/me')
    ) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          const fallbackRefresh = tokenStorage.getRefreshToken();
          refreshPromise = apiClient
            .post('/auth/refresh', fallbackRefresh ? { refreshToken: fallbackRefresh } : {})
            .finally(() => {
              refreshPromise = null;
            });
        }
        await refreshPromise;
        return apiClient(original);
      } catch {
        tokenStorage.clearAll();
      }
    }

    let message =
      error.response?.data?.error?.message ||
      error.response?.data?.error ||
      error.message ||
      'Request failed';

    if (error.code === 'ECONNABORTED' || status === 502 || status === 503 || status === 504) {
      message =
        'Backend server is waking up (Render free-tier cold start) or temporarily unavailable. Please wait 15–30 seconds and try again.';
    } else if (error.code === 'ERR_NETWORK' && !error.response) {
      message =
        'Cannot reach backend API (network or CORS issue). Verify VITE_API_URL on Vercel and CLIENT_URL on Render.';
    }

    const enriched = new Error(message);
    enriched.status = status;
    enriched.code = error.response?.data?.error?.code || error.code;
    throw enriched;
  }
);

export async function ensureCsrfCookie() {
  if (!readCookie('eg_csrf_token') && !tokenStorage.getCsrfToken()) {
    await apiClient.get('/auth/csrf').catch(() => {});
  }
}