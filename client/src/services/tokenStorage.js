const ACCESS_KEY = 'eg_access_token_fallback';
const REFRESH_KEY = 'eg_refresh_token_fallback';
const CSRF_KEY = 'eg_csrf_token_fallback';

let memAccessToken = '';
let memRefreshToken = '';
let memCsrfToken = '';

function safeStorageGet(key) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key) || '';
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
  return '';
}

function safeStorageSet(key, val) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (val) window.localStorage.setItem(key, val);
      else window.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}

export const tokenStorage = {
  getAccessToken() {
    return memAccessToken || safeStorageGet(ACCESS_KEY);
  },

  getRefreshToken() {
    return memRefreshToken || safeStorageGet(REFRESH_KEY);
  },

  getCsrfToken() {
    return memCsrfToken || safeStorageGet(CSRF_KEY);
  },

  setTokens({ accessToken, refreshToken, csrfToken } = {}) {
    if (accessToken !== undefined) {
      memAccessToken = accessToken || '';
      safeStorageSet(ACCESS_KEY, memAccessToken);
    }
    if (refreshToken !== undefined) {
      memRefreshToken = refreshToken || '';
      safeStorageSet(REFRESH_KEY, memRefreshToken);
    }
    if (csrfToken !== undefined) {
      memCsrfToken = csrfToken || '';
      safeStorageSet(CSRF_KEY, memCsrfToken);
    }
  },

  clearAll() {
    memAccessToken = '';
    memRefreshToken = '';
    memCsrfToken = '';
    safeStorageSet(ACCESS_KEY, '');
    safeStorageSet(REFRESH_KEY, '');
    safeStorageSet(CSRF_KEY, '');
  },
};