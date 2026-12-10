import { assertPersistenceReady } from '../config/prisma.js';
import { userRepository } from '../repositories/userRepository.js';
import { toPublicUserDto } from '../models/dtoTransformers.js';
import { hashPassword, verifyPassword } from '../security/password.js';
import { ApiError } from '../utils/apiError.js';

async function assertDbReady() {
  await assertPersistenceReady('Database is currently unavailable.');
}

export const userService = {
  async updateProfile(userId, payload, reqMeta = {}) {
    await assertDbReady();
    const updated = await userRepository.updateProfile(userId, payload);
    if (!updated) throw ApiError.notFound('User profile not found.');

    await userRepository.writeAuditLog({
      userId,
      action: 'PROFILE_UPDATED',
      resourceType: 'UserProfile',
      resourceId: userId,
      ipAddress: reqMeta.ipAddress,
    });

    return toPublicUserDto(updated);
  },

  async updatePreferences(userId, payload) {
    await assertDbReady();
    const updated = await userRepository.updatePreferences(userId, payload);
    return toPublicUserDto(updated);
  },

  async changePassword(userId, { currentPassword, newPassword }, reqMeta = {}) {
    await assertDbReady();
    const user = await userRepository.findById(userId);
    if (!user || !user.passwordHash) {
      throw ApiError.badRequest('Password login is not configured for this account.');
    }
    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      throw ApiError.badRequest('Current password is incorrect.');
    }

    const nextHash = await hashPassword(newPassword);
    await userRepository.updatePassword(userId, nextHash);
    await userRepository.revokeAllUserSessions(userId);
    await userRepository.writeAuditLog({
      userId,
      action: 'PASSWORD_CHANGED',
      resourceType: 'User',
      resourceId: userId,
      ipAddress: reqMeta.ipAddress,
    });

    return { updated: true };
  },

  async deleteAccount(userId, reqMeta = {}) {
    await assertDbReady();
    await userRepository.writeAuditLog({
      userId,
      action: 'ACCOUNT_DELETED',
      resourceType: 'User',
      resourceId: userId,
      ipAddress: reqMeta.ipAddress,
    });
    await userRepository.deleteAccount(userId);
    return { deleted: true };
  },
};
