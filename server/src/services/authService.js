import { env } from '../config/env.js';
import { assertPersistenceReady } from '../config/prisma.js';
import { userRepository } from '../repositories/userRepository.js';
import { toPublicUserDto } from '../models/dtoTransformers.js';
import { hashPassword, verifyPassword } from '../security/password.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../security/jwt.js';
import { generateCsrfToken } from '../security/csrf.js';
import {
  generateOpaqueToken,
  generateSixDigitOtp,
  hashToken,
} from '../security/tokens.js';
import { sendTransactionalEmail } from '../providers/emailProvider.js';
import { ApiError } from '../utils/apiError.js';

async function assertDbReady() {
  await assertPersistenceReady(
    'PostgreSQL database is not connected. Configure DATABASE_URL and run Prisma migrations to enable persistent accounts.'
  );
}

async function issueSessionTokens(user, { userAgent, ipAddress } = {}) {
  const publicUser = toPublicUserDto(user);
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: publicUser.role,
    permissions: publicUser.permissions,
  });
  const refreshToken = signRefreshToken({ sub: user.id });
  const csrfToken = generateCsrfToken();

  await userRepository.createSession({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    userAgent: userAgent || null,
    ipAddress: ipAddress || null,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  return { accessToken, refreshToken, csrfToken, user: publicUser };
}

export const authService = {
  async register({ fullName, email, password, experienceLevel }, reqMeta = {}) {
    await assertDbReady();
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw ApiError.conflict('An account with this email address already exists.');
    }

    const passwordHash = await hashPassword(password);
    const user = await userRepository.createUser({
      email,
      passwordHash,
      fullName,
      experienceLevel,
      roleName: 'USER',
      emailVerified: false,
    });

    const rawToken = generateOpaqueToken(24);
    const rawOtp = generateSixDigitOtp();
    await userRepository.createVerificationToken({
      userId: user.id,
      tokenHash: hashToken(rawToken),
      otpCodeHash: hashToken(rawOtp),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${rawToken}`;
    const emailDelivery = await sendTransactionalEmail({
      to: user.email,
      subject: 'Verify your EquityGrid Research account',
      text: `Your EquityGrid verification code is ${rawOtp}. Or verify via: ${verifyUrl}`,
      html: `<p>Welcome to EquityGrid, ${fullName}.</p><p>Your 6-digit verification code is <strong>${rawOtp}</strong> (expires in 30 minutes).</p><p><a href="${verifyUrl}">Verify email address</a></p>`,
    });

    await userRepository.writeAuditLog({
      userId: user.id,
      action: 'AUTH_REGISTER',
      resourceType: 'User',
      resourceId: user.id,
      ipAddress: reqMeta.ipAddress,
      userAgent: reqMeta.userAgent,
    });

    const session = await issueSessionTokens(user, reqMeta);
    return {
      ...session,
      verificationEmailSent: emailDelivery.delivered,
      emailProvider: emailDelivery.provider,
    };
  },

  async login({ email, password }, reqMeta = {}) {
    await assertDbReady();
    const user = await userRepository.findByEmail(email);
    if (!user || user.status === 'DELETED' || !user.passwordHash) {
      throw ApiError.unauthorized('Invalid email or password.');
    }
    if (user.status === 'SUSPENDED') {
      throw ApiError.forbidden('Account is suspended. Contact platform support.');
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      await userRepository.writeAuditLog({
        userId: user.id,
        action: 'AUTH_LOGIN_FAILED',
        resourceType: 'User',
        resourceId: user.id,
        ipAddress: reqMeta.ipAddress,
        userAgent: reqMeta.userAgent,
      });
      throw ApiError.unauthorized('Invalid email or password.');
    }

    await userRepository.updateLastLogin(user.id);
    await userRepository.writeAuditLog({
      userId: user.id,
      action: 'AUTH_LOGIN_SUCCESS',
      resourceType: 'User',
      resourceId: user.id,
      ipAddress: reqMeta.ipAddress,
      userAgent: reqMeta.userAgent,
    });

    return issueSessionTokens(user, reqMeta);
  },

  async refreshSession(refreshToken, reqMeta = {}) {
    await assertDbReady();
    if (!refreshToken) {
      throw ApiError.unauthorized('Missing refresh session.');
    }
    try {
      verifyRefreshToken(refreshToken);
    } catch {
      throw ApiError.unauthorized('Refresh session expired. Please sign in again.');
    }

    const session = await userRepository.findActiveSessionByHash(hashToken(refreshToken));
    if (!session || !session.user || session.user.status !== 'ACTIVE') {
      throw ApiError.unauthorized('Session revoked or invalid.');
    }

    await userRepository.revokeSessionByHash(hashToken(refreshToken));
    return issueSessionTokens(session.user, reqMeta);
  },

  async logout(refreshToken, userId = null, reqMeta = {}) {
    if (refreshToken) {
      await userRepository.revokeSessionByHash(hashToken(refreshToken));
    }
    if (userId) {
      await userRepository.writeAuditLog({
        userId,
        action: 'AUTH_LOGOUT',
        resourceType: 'Session',
        ipAddress: reqMeta.ipAddress,
        userAgent: reqMeta.userAgent,
      });
    }
  },

  async sendVerificationCode(email) {
    await assertDbReady();
    const user = await userRepository.findByEmail(email);
    if (!user) {
      // Never disclose account existence on unauthenticated resend
      return { sent: true };
    }
    const rawToken = generateOpaqueToken(24);
    const rawOtp = generateSixDigitOtp();
    await userRepository.createVerificationToken({
      userId: user.id,
      tokenHash: hashToken(rawToken),
      otpCodeHash: hashToken(rawOtp),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${rawToken}`;
    const emailDelivery = await sendTransactionalEmail({
      to: user.email,
      subject: 'Your EquityGrid verification code',
      text: `Your 6-digit verification code is ${rawOtp}. Link: ${verifyUrl}`,
      html: `<p>Your 6-digit verification code is <strong>${rawOtp}</strong>.</p>`,
    });

    return {
      sent: true,
      delivered: emailDelivery.delivered,
      provider: emailDelivery.provider,
    };
  },

  async verifyEmail({ email, token, otp }) {
    await assertDbReady();
    const verifiedUser = await userRepository.verifyEmailWithTokenOrOtp({
      email,
      tokenHash: token ? hashToken(token) : null,
      otpCodeHash: otp ? hashToken(otp) : null,
    });
    if (!verifiedUser) {
      throw ApiError.badRequest('Verification token or 6-digit code is invalid or expired.');
    }
    return toPublicUserDto(verifiedUser);
  },

  async requestPasswordReset(email, reqMeta = {}) {
    await assertDbReady();
    const user = await userRepository.findByEmail(email);
    if (!user || user.status !== 'ACTIVE') {
      return { requested: true };
    }

    const rawToken = generateOpaqueToken(32);
    await userRepository.createPasswordResetToken({
      userId: user.id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    const resetUrl = `${env.CLIENT_URL}/reset-password?token=${rawToken}`;
    const delivery = await sendTransactionalEmail({
      to: user.email,
      subject: 'Reset your EquityGrid password',
      text: `Reset your EquityGrid password within 30 minutes using this link: ${resetUrl}`,
      html: `<p>Click to reset your EquityGrid password (valid 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
    });

    await userRepository.writeAuditLog({
      userId: user.id,
      action: 'AUTH_PASSWORD_RESET_REQUESTED',
      resourceType: 'User',
      resourceId: user.id,
      ipAddress: reqMeta.ipAddress,
    });

    return {
      requested: true,
      delivered: delivery.delivered,
      provider: delivery.provider,
    };
  },

  async resetPassword({ token, newPassword }, reqMeta = {}) {
    await assertDbReady();
    const newHash = await hashPassword(newPassword);
    const userId = await userRepository.consumePasswordResetToken({
      tokenHash: hashToken(token),
      newPasswordHash: newHash,
    });
    if (!userId) {
      throw ApiError.badRequest('Password reset token is invalid or has expired.');
    }

    await userRepository.writeAuditLog({
      userId,
      action: 'AUTH_PASSWORD_RESET_COMPLETED',
      resourceType: 'User',
      resourceId: userId,
      ipAddress: reqMeta.ipAddress,
    });

    return { reset: true };
  },

  async getCurrentUser(userId) {
    await assertDbReady();
    const user = await userRepository.findById(userId);
    if (!user || user.status !== 'ACTIVE') {
      throw ApiError.unauthorized('User account not found.');
    }
    return toPublicUserDto(user);
  },

  getGoogleOAuthStatus() {
    const configured = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
    return {
      configured,
      authorizationUrl: configured
        ? `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(env.GOOGLE_CLIENT_ID)}&redirect_uri=${encodeURIComponent(env.GOOGLE_CALLBACK_URL)}&response_type=code&scope=${encodeURIComponent('openid email profile')}`
        : null,
      documentationNote: configured
        ? 'Google OAuth 2.0 ready.'
        : 'Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env to enable Google Sign-In.',
    };
  },
};
