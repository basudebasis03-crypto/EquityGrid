import { userService } from '../services/userService.js';
import { authService } from '../services/authService.js';
import { clearAuthCookies } from '../security/cookies.js';
import { getPrisma, isDatabaseConnected } from '../config/prisma.js';

export const userController = {
  async getProfile(req, res, next) {
    try {
      const user = await authService.getCurrentUser(req.user.id);
      res.json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const user = await userService.updateProfile(req.user.id, req.validatedBody, { ipAddress: req.ip });
      res.json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  },

  async updatePreferences(req, res, next) {
    try {
      const user = await userService.updatePreferences(req.user.id, req.validatedBody);
      res.json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  },

  async changePassword(req, res, next) {
    try {
      const result = await userService.changePassword(req.user.id, req.validatedBody, { ipAddress: req.ip });
      clearAuthCookies(res);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async deleteAccount(req, res, next) {
    try {
      const result = await userService.deleteAccount(req.user.id, { ipAddress: req.ip });
      clearAuthCookies(res);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async listNotifications(req, res, next) {
    try {
      if (!isDatabaseConnected()) {
        return res.json({ success: true, data: { items: [] } });
      }
      const items = await getPrisma().notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 30,
      });
      res.json({ success: true, data: { items } });
    } catch (err) {
      next(err);
    }
  },

  async markNotificationRead(req, res, next) {
    try {
      if (!isDatabaseConnected()) {
        return res.json({ success: true, data: { updated: false } });
      }
      await getPrisma().notification.updateMany({
        where: { id: req.params.id, userId: req.user.id },
        data: { isRead: true, readAt: new Date() },
      });
      res.json({ success: true, data: { updated: true } });
    } catch (err) {
      next(err);
    }
  },
};
