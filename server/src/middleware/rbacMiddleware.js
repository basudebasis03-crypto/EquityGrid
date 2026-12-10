import { ApiError } from '../utils/apiError.js';

export function requireRole(allowedRoles = []) {
  const set = new Set(allowedRoles.map((r) => String(r).toUpperCase()));
  return (req, _res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (!set.has(String(req.user.role || '').toUpperCase())) {
      return next(ApiError.forbidden('Insufficient role permissions.'));
    }
    return next();
  };
}

export function requirePermission(permissionCode) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (String(req.user.role).toUpperCase() === 'ADMIN') {
      return next();
    }
    if (!req.user.permissions?.includes(permissionCode)) {
      return next(ApiError.forbidden(`Missing required permission: ${permissionCode}`));
    }
    return next();
  };
}
