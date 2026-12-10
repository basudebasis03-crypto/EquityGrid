import { adminService } from '../services/adminService.js';

export const adminController = {
  async listUsers(req, res, next) {
    try {
      const result = await adminService.listUsers(req.query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getMetrics(_req, res, next) {
    try {
      const metrics = await adminService.getSystemMetrics();
      res.json({ success: true, data: { metrics } });
    } catch (err) {
      next(err);
    }
  },
};
