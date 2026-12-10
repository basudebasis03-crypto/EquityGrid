import { getPrisma, resolveStorageBackend } from '../config/prisma.js';
import { deriveInitials } from '../models/dtoTransformers.js';
import { devFallbackStore, noteDevFallbackActive } from './devFallbackStore.js';

const USER_INCLUDE = {
  role: {
    include: {
      permissions: {
        include: { permission: true },
      },
    },
  },
  profile: true,
  preferences: true,
};

async function getMode(scope = 'user') {
  const mode = await resolveStorageBackend();
  if (mode === 'dev-fallback') noteDevFallbackActive(scope);
  return mode;
}

export const userRepository = {
  async findByEmail(email) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.findByEmail(email);
    if (mode !== 'prisma') return null;
    return getPrisma().user.findUnique({
      where: { email: String(email).toLowerCase() },
      include: USER_INCLUDE,
    });
  },

  async findById(id) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.findById(id);
    if (mode !== 'prisma') return null;
    return getPrisma().user.findUnique({
      where: { id },
      include: USER_INCLUDE,
    });
  },

  async ensureDefaultRole(name = 'USER') {
    const prisma = getPrisma();
    return prisma.role.upsert({
      where: { name },
      update: {},
      create: {
        name,
        description: name === 'ADMIN' ? 'Platform administrator' : 'Standard EquityGrid research member',
      },
    });
  },

  async createUser({ email, passwordHash, fullName, experienceLevel = 'BEGINNER', roleName = 'USER', emailVerified = false }) {
    const mode = await getMode();
    if (mode === 'dev-fallback') {
      return devFallbackStore.createUser({
        email,
        passwordHash,
        fullName,
        experienceLevel,
        roleName,
        emailVerified,
      });
    }
    const prisma = getPrisma();
    const role = await this.ensureDefaultRole(roleName);
    return prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        roleId: role.id,
        emailVerified,
        emailVerifiedAt: emailVerified ? new Date() : null,
        profile: {
          create: {
            fullName,
            initials: deriveInitials(fullName, email),
            experienceLevel,
          },
        },
        preferences: {
          create: {
            theme: 'dark',
            currency: 'USD',
            defaultMarket: 'GLOBAL',
            guidanceLevel: experienceLevel,
          },
        },
      },
      include: USER_INCLUDE,
    });
  },

  async updateLastLogin(userId) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.updateLastLogin(userId);
    if (mode !== 'prisma') return;
    await getPrisma().user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  },

  async createSession({ userId, tokenHash, userAgent, ipAddress, expiresAt }) {
    const mode = await getMode();
    if (mode === 'dev-fallback') {
      return devFallbackStore.createSession({ userId, tokenHash, userAgent, ipAddress, expiresAt });
    }
    return getPrisma().session.create({
      data: { userId, tokenHash, userAgent, ipAddress, expiresAt },
    });
  },

  async findActiveSessionByHash(tokenHash) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.findActiveSessionByHash(tokenHash);
    if (mode !== 'prisma') return null;
    return getPrisma().session.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: { include: USER_INCLUDE } },
    });
  },

  async revokeSessionByHash(tokenHash) {
    if (!tokenHash) return;
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.revokeSessionByHash(tokenHash);
    if (mode !== 'prisma') return;
    await getPrisma().session.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async revokeAllUserSessions(userId) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.revokeAllUserSessions(userId);
    if (mode !== 'prisma') return;
    await getPrisma().session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async createVerificationToken({ userId, tokenHash, otpCodeHash, expiresAt }) {
    const mode = await getMode();
    if (mode === 'dev-fallback') {
      return devFallbackStore.createVerificationToken({ userId, tokenHash, otpCodeHash, expiresAt });
    }
    return getPrisma().emailVerificationToken.create({
      data: { userId, tokenHash, otpCodeHash, expiresAt },
    });
  },

  async verifyEmailWithTokenOrOtp({ email, tokenHash, otpCodeHash }) {
    const mode = await getMode();
    if (mode === 'dev-fallback') {
      return devFallbackStore.verifyEmailWithTokenOrOtp({ email, tokenHash, otpCodeHash });
    }
    const prisma = getPrisma();
    const record = await prisma.emailVerificationToken.findFirst({
      where: {
        verifiedAt: null,
        expiresAt: { gt: new Date() },
        ...(email ? { user: { email: email.toLowerCase() } } : {}),
        OR: [
          ...(tokenHash ? [{ tokenHash }] : []),
          ...(otpCodeHash ? [{ otpCodeHash }] : []),
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!record) return null;

    await prisma.$transaction([
      prisma.emailVerificationToken.update({
        where: { id: record.id },
        data: { verifiedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: record.userId },
        data: { emailVerified: true, emailVerifiedAt: new Date() },
      }),
    ]);

    return this.findById(record.userId);
  },

  async createPasswordResetToken({ userId, tokenHash, expiresAt }) {
    const mode = await getMode();
    if (mode === 'dev-fallback') {
      return devFallbackStore.createPasswordResetToken({ userId, tokenHash, expiresAt });
    }
    return getPrisma().passwordResetToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  },

  async consumePasswordResetToken({ tokenHash, newPasswordHash }) {
    const mode = await getMode();
    if (mode === 'dev-fallback') {
      return devFallbackStore.consumePasswordResetToken({ tokenHash, newPasswordHash });
    }
    const prisma = getPrisma();
    const record = await prisma.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
    });
    if (!record) return null;

    await prisma.$transaction([
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash: newPasswordHash },
      }),
      prisma.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return record.userId;
  },

  async updateProfile(userId, updates) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.updateProfile(userId, updates);
    const prisma = getPrisma();
    const user = await this.findById(userId);
    if (!user) return null;
    const nextFullName = updates.fullName ?? user.profile?.fullName ?? user.email;
    await prisma.userProfile.upsert({
      where: { userId },
      update: {
        ...(updates.fullName !== undefined ? { fullName: updates.fullName, initials: deriveInitials(nextFullName, user.email) } : {}),
        ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
        ...(updates.experienceLevel !== undefined ? { experienceLevel: updates.experienceLevel } : {}),
        ...(updates.country !== undefined ? { country: updates.country } : {}),
      },
      create: {
        userId,
        fullName: nextFullName,
        initials: deriveInitials(nextFullName, user.email),
        bio: updates.bio || null,
        experienceLevel: updates.experienceLevel || 'BEGINNER',
        country: updates.country || 'US',
      },
    });
    return this.findById(userId);
  },

  async updatePreferences(userId, updates) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.updatePreferences(userId, updates);
    const prisma = getPrisma();
    await prisma.userPreference.upsert({
      where: { userId },
      update: updates,
      create: { userId, ...updates },
    });
    return this.findById(userId);
  },

  async updatePassword(userId, passwordHash) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.updatePassword(userId, passwordHash);
    return getPrisma().user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  },

  async deleteAccount(userId) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.deleteAccount(userId);
    const prisma = getPrisma();
    await prisma.$transaction([
      prisma.session.updateMany({ where: { userId }, data: { revokedAt: new Date() } }),
      prisma.user.update({
        where: { id: userId },
        data: {
          status: 'DELETED',
          deletedAt: new Date(),
          email: `deleted_${userId}@removed.equitygrid.local`,
          passwordHash: null,
        },
      }),
    ]);
  },

  async listUsers({ skip = 0, limit = 20 }) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.listUsers({ skip, limit });
    const prisma = getPrisma();
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: USER_INCLUDE,
      }),
      prisma.user.count(),
    ]);
    return { items, total };
  },

  async writeAuditLog({ userId, action, resourceType, resourceId, ipAddress, userAgent, metadataJson }) {
    const mode = await getMode();
    if (mode !== 'prisma') return;
    await getPrisma().auditLog.create({
      data: { userId, action, resourceType, resourceId, ipAddress, userAgent, metadataJson },
    });
  },
};
