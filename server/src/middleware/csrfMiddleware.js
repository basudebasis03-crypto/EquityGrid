import {
  ACCESS_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from '../security/cookies.js';
import { verifyCsrfToken } from '../security/csrf.js';
import { ApiError } from '../utils/apiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_EXEMPT_PATHS = new Set([
  '/api/v1/auth/login',
  '/api/v1/auth/register',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
  '/api/v1/auth/refresh',
  '/api/v1/auth/verify-email',
  '/api/v1/auth/resend-verification',
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
  '/api/auth/refresh',
  '/api/auth/verify-email',
  '/api/auth/resend-verification',
]);

export function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (CSRF_EXEMPT_PATHS.has(req.path) || CSRF_EXEMPT_PATHS.has(req.originalUrl.split('?')[0])) {
    return next();
  }

  const hasAuthCookies = Boolean(
    req.cookies?.[ACCESS_COOKIE_NAME] || req.cookies?.[REFRESH_COOKIE_NAME]
  );

  // Requests without cookie-borne session credentials cannot suffer cookie CSRF
  if (!hasAuthCookies) {
    return next();
  }

  // If authenticated purely via Bearer header without cookies, CSRF doesn't apply
  if (req.headers.authorization?.startsWith('Bearer ') && !req.cookies?.[ACCESS_COOKIE_NAME]) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken || !verifyCsrfToken(headerToken)) {
    return next(ApiError.forbidden('Invalid or missing CSRF token. Refresh the page and try again.'));
  }

  return next();
}
