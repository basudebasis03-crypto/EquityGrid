import { verifyAccessToken } from '../security/jwt.js';
import { ACCESS_COOKIE_NAME } from '../security/cookies.js';
import { ApiError } from '../utils/apiError.js';

function extractAccessToken(req) {
  const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME];
  if (cookieToken) return cookieToken;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export function authenticateRequired(req, _res, next) {
  const token = extractAccessToken(req);
  if (!token) {
    return next(ApiError.unauthorized('Please sign in to access this feature.'));
  }

  try {
    const decoded = verifyAccessToken(token);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role || 'USER',
      permissions: Array.isArray(decoded.permissions) ? decoded.permissions : [],
    };
    return next();
  } catch {
    return next(ApiError.unauthorized('Session expired or invalid. Please sign in again.'));
  }
}

export function authenticateOptional(req, _res, next) {
  const token = extractAccessToken(req);
  if (!token) return next();
  try {
    const decoded = verifyAccessToken(token);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role || 'USER',
      permissions: Array.isArray(decoded.permissions) ? decoded.permissions : [],
    };
  } catch {
    // ignore expired optional token
  }
  return next();
}
