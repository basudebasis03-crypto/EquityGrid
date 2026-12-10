import { env } from '../config/env.js';

export const ACCESS_COOKIE_NAME = 'eg_access_token';
export const REFRESH_COOKIE_NAME = 'eg_refresh_token';
export const CSRF_COOKIE_NAME = 'eg_csrf_token';

/**
 * Resolves cookie flags safely for both local HTTP dev/Playwright and live HTTPS cross-domain
 * deployments (e.g., Vercel frontend on *.vercel.app + Render API on *.onrender.com).
 * Cross-site credentialed requests require SameSite=None and Secure=true.
 */
export function resolveCookieSecurity(req = null) {
  const reqProto = req?.get?.('x-forwarded-proto') || req?.protocol || '';
  const originHeader = req?.get?.('origin') || '';
  const isHttpsReq =
    Boolean(req?.secure) ||
    String(reqProto).toLowerCase().includes('https') ||
    /^https:\/\//i.test(originHeader);
  const isHttpsClientEnv = /^https:\/\//i.test(env.CLIENT_URL || '') || /^https:\/\//i.test(env.APP_URL || '');
  const isLocalHttpProd =
    env.NODE_ENV === 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1)/i.test(env.CLIENT_URL || '') &&
    !isHttpsReq;

  const crossSiteSecure = isHttpsReq || isHttpsClientEnv || (env.NODE_ENV === 'production' && !isLocalHttpProd);

  return {
    secure: crossSiteSecure,
    sameSite: crossSiteSecure ? 'none' : 'lax',
  };
}

function baseCookieOptions(req = null) {
  const { secure, sameSite } = resolveCookieSecurity(req);
  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
  };
}

export function setAuthCookies(res, { accessToken, refreshToken, csrfToken }, req = null) {
  const base = baseCookieOptions(req);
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
      httpOnly: false,
      secure: base.secure,
      sameSite: base.sameSite,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}

export function clearAuthCookies(res, req = null) {
  const base = baseCookieOptions(req);
  res.clearCookie(ACCESS_COOKIE_NAME, base);
  res.clearCookie(REFRESH_COOKIE_NAME, base);
  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: base.secure,
    sameSite: base.sameSite,
    path: '/',
  });
}