import { env } from '../config/env.js';

export const ACCESS_COOKIE_NAME = 'eg_access_token';
export const REFRESH_COOKIE_NAME = 'eg_refresh_token';
export const CSRF_COOKIE_NAME = 'eg_csrf_token';

function baseCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'lax' : 'lax',
    path: '/',
  };
}

export function setAuthCookies(res, { accessToken, refreshToken, csrfToken }) {
  const base = baseCookieOptions();
  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    ...base,
    maxAge: 15 * 60 * 1000,
  });
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...base,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  if (csrfToken) {
    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false, // Readable by frontend JS to send in X-CSRF-Token header (double-submit pattern)
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}

export function clearAuthCookies(res) {
  const base = baseCookieOptions();
  res.clearCookie(ACCESS_COOKIE_NAME, base);
  res.clearCookie(REFRESH_COOKIE_NAME, base);
  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}
