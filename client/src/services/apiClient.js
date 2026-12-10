import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api/v1';

function readCookie(name) {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

export const apiClient = axios.create({
  baseURL,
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
  const method = (config.method || 'get').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = readCookie('eg_csrf_token');
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf;
    }
  }
  return config;
});

let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    if (
      status === 401 &&
      original &&
      !original._retry &&
      !String(original.url || '').includes('/auth/login') &&
      !String(original.url || '').includes('/auth/refresh') &&
      !String(original.url || '').includes('/auth/me')
    ) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = apiClient.post('/auth/refresh').finally(() => {
            refreshPromise = null;
          });
        }
        await refreshPromise;
        return apiClient(original);
      } catch {
        // Refresh failed; caller handles unauthenticated state
      }
    }

    const message =
      error.response?.data?.error?.message ||
      error.response?.data?.error ||
      error.message ||
      'Request failed';
    const enriched = new Error(message);
    enriched.status = status;
    enriched.code = error.response?.data?.error?.code;
    throw enriched;
  }
);

export async function ensureCsrfCookie() {
  if (!readCookie('eg_csrf_token')) {
    await apiClient.get('/auth/csrf').catch(() => {});
  }
}
