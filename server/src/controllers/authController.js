import { authService } from '../services/authService.js';
import {
  clearAuthCookies,
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
} from '../security/cookies.js';
import { generateCsrfToken } from '../security/csrf.js';
import { env } from '../config/env.js';

function getReqMeta(req) {
  return {
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  };
}

export const authController = {
  getCsrf(req, res) {
    const existing = req.cookies?.[CSRF_COOKIE_NAME];
    const token = existing || generateCsrfToken();
    res.cookie(CSRF_COOKIE_NAME, token, {
      httpOnly: false,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ success: true, data: { csrfToken: token } });
  },

  async register(req, res, next) {
    try {
      const result = await authService.register(req.validatedBody, getReqMeta(req));
      setAuthCookies(res, result);
      res.status(201).json({
        success: true,
        data: {
          user: result.user,
          verificationEmailSent: result.verificationEmailSent,
          emailProvider: result.emailProvider,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async login(req, res, next) {
    try {
      const result = await authService.login(req.validatedBody, getReqMeta(req));
      setAuthCookies(res, result);
      res.json({
        success: true,
        data: { user: result.user },
      });
    } catch (err) {
      next(err);
    }
  },

  async refresh(req, res, next) {
    try {
      const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
      const result = await authService.refreshSession(refreshToken, getReqMeta(req));
      setAuthCookies(res, result);
      res.json({ success: true, data: { user: result.user } });
    } catch (err) {
      clearAuthCookies(res);
      next(err);
    }
  },

  async logout(req, res, next) {
    try {
      const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
      await authService.logout(refreshToken, req.user?.id || null, getReqMeta(req));
      clearAuthCookies(res);
      res.json({ success: true, data: { loggedOut: true } });
    } catch (err) {
      next(err);
    }
  },

  async me(req, res, next) {
    try {
      const user = await authService.getCurrentUser(req.user.id);
      res.json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  },

  async session(req, res) {
    if (req.user?.id) {
      try {
        const user = await authService.getCurrentUser(req.user.id);
        return res.json({ success: true, data: { authenticated: true, user } });
      } catch {
        // Fall through to refresh cookie check below
      }
    }

    const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (refreshToken) {
      try {
        const result = await authService.refreshSession(refreshToken, getReqMeta(req));
        setAuthCookies(res, result);
        return res.json({ success: true, data: { authenticated: true, user: result.user } });
      } catch {
        clearAuthCookies(res);
      }
    }

    return res.json({ success: true, data: { authenticated: false, user: null } });
  },

  async resendVerification(req, res, next) {
    try {
      const result = await authService.sendVerificationCode(req.validatedBody.email);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async verifyEmail(req, res, next) {
    try {
      const user = await authService.verifyEmail(req.validatedBody);
      res.json({ success: true, data: { user, verified: true } });
    } catch (err) {
      next(err);
    }
  },

  async forgotPassword(req, res, next) {
    try {
      const result = await authService.requestPasswordReset(req.validatedBody.email, getReqMeta(req));
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async resetPassword(req, res, next) {
    try {
      const result = await authService.resetPassword(req.validatedBody, getReqMeta(req));
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  googleOAuthStatus(_req, res) {
    res.json({ success: true, data: authService.getGoogleOAuthStatus() });
  },
};
