import { assertPersistenceReady, getPrisma, isDatabaseConnected } from '../config/prisma.js';
import { userRepository } from '../repositories/userRepository.js';
import { toPublicUserDto } from '../models/dtoTransformers.js';
import { parsePagination, paginatedResponse } from '../utils/pagination.js';

export const adminService = {
  async listUsers(query) {
    await assertPersistenceReady('Database is required for admin operations.');
    const pageOpts = parsePagination(query);
    const { items, total } = await userRepository.listUsers(pageOpts);
    return paginatedResponse(items.map(toPublicUserDto), total, pageOpts);
  },

  async getSystemMetrics() {
    if (!isDatabaseConnected()) {
      return {
        databaseConnected: false,
        usersCount: 0,
        reportsCount: 0,
        apiCallsLast24h: 0,
      };
    }
    const prisma = getPrisma();
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [usersCount, reportsCount, apiCallsLast24h] = await Promise.all([
      prisma.user.count({ where: { status: { not: 'DELETED' } } }),
      prisma.researchReport.count(),
      prisma.aPIUsage.count({ where: { createdAt: { gte: since } } }),
    ]);

    return {
      databaseConnected: true,
      usersCount,
      reportsCount,
      apiCallsLast24h,
    };
  },
};
