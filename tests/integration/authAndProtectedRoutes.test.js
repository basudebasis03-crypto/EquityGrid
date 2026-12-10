import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../server/src/app.js';
import { setPrismaForTesting } from '../../server/src/config/prisma.js';

function createInMemoryPrismaMock() {
  const roles = new Map([
    ['USER', { id: 'role-user', name: 'USER', permissions: [{ permission: { code: 'research:run' } }] }],
    ['ADMIN', { id: 'role-admin', name: 'ADMIN', permissions: [{ permission: { code: 'admin:users' } }] }],
  ]);
  const users = new Map();
  const sessions = new Map();
  const resetTokens = new Map();
  const verifTokens = new Map();
  const watchlists = new Map();
  let seq = 1;

  const client = {
    $queryRaw: async () => 1,
    $transaction: async (ops) => Promise.all(ops),
    role: {
      upsert: async ({ where }) => roles.get(where.name),
    },
    user: {
      findUnique: async ({ where }) => {
        if (where.email) {
          return Array.from(users.values()).find((u) => u.email === where.email) || null;
        }
        return users.get(where.id) || null;
      },
      create: async ({ data }) => {
        const id = `u-${seq++}`;
        const role = Array.from(roles.values()).find((r) => r.id === data.roleId) || roles.get('USER');
        const user = {
          id,
          email: data.email,
          passwordHash: data.passwordHash,
          roleId: role.id,
          role,
          status: 'ACTIVE',
          emailVerified: data.emailVerified || false,
          profile: { ...data.profile.create, subscriptionTier: 'FREE', monthlyAiLimit: 50 },
          preferences: { ...data.preferences.create },
          createdAt: new Date(),
          lastLoginAt: null,
        };
        users.set(id, user);
        return user;
      },
      update: async ({ where, data }) => {
        const u = users.get(where.id);
        if (!u) return null;
        Object.assign(u, data);
        return u;
      },
      count: async () => users.size,
      findMany: async () => Array.from(users.values()),
    },
    userProfile: {
      upsert: async ({ where, update }) => {
        const u = users.get(where.userId);
        if (u) Object.assign(u.profile, update);
        return u?.profile;
      },
    },
    userPreference: {
      upsert: async ({ where, update }) => {
        const u = users.get(where.userId);
        if (u) Object.assign(u.preferences, update);
        return u?.preferences;
      },
    },
    session: {
      create: async ({ data }) => {
        const s = { id: `s-${seq++}`, ...data, revokedAt: null };
        sessions.set(s.id, s);
        return s;
      },
      findFirst: async ({ where }) => {
        const found = Array.from(sessions.values()).find(
          (s) => s.tokenHash === where.tokenHash && !s.revokedAt && s.expiresAt > new Date()
        );
        return found ? { ...found, user: users.get(found.userId) } : null;
      },
      updateMany: async ({ where, data }) => {
        for (const s of sessions.values()) {
          if ((where.tokenHash && s.tokenHash === where.tokenHash) || (where.userId && s.userId === where.userId)) {
            s.revokedAt = data.revokedAt;
          }
        }
      },
    },
    emailVerificationToken: {
      create: async ({ data }) => {
        const r = { id: `ev-${seq++}`, ...data, verifiedAt: null };
        verifTokens.set(r.id, r);
        return r;
      },
    },
    passwordResetToken: {
      create: async ({ data }) => {
        const r = { id: `pr-${seq++}`, ...data, usedAt: null };
        resetTokens.set(r.id, r);
        return r;
      },
      findFirst: async ({ where }) =>
        Array.from(resetTokens.values()).find(
          (t) => t.tokenHash === where.tokenHash && !t.usedAt && t.expiresAt > new Date()
        ) || null,
      update: async ({ where, data }) => {
        const r = resetTokens.get(where.id);
        if (r) Object.assign(r, data);
        return r;
      },
    },
    watchlist: {
      findMany: async ({ where }) => Array.from(watchlists.values()).filter((w) => w.userId === where.userId),
      create: async ({ data }) => {
        const w = { id: `wl-${seq++}`, ...data, items: [] };
        watchlists.set(w.id, w);
        return w;
      },
      deleteMany: async ({ where }) => {
        const w = watchlists.get(where.id);
        if (w && w.userId === where.userId) {
          watchlists.delete(where.id);
          return { count: 1 };
        }
        return { count: 0 };
      },
    },
    auditLog: { create: async () => ({}) },
    aPIUsage: { create: async () => ({}), count: async () => 0 },
  };
  return client;
}

describe('Auth, Protected Routes, RBAC & Watchlist API Integration', () => {
  let app;

  beforeEach(() => {
    setPrismaForTesting(createInMemoryPrismaMock(), true);
    app = createApp();
  });

  it('registers, authenticates via HTTP-only cookies, blocks unauthenticated access, enforces CSRF & RBAC, and logs out', async () => {
    // 1. Unauthenticated access to protected route returns 401
    const unauthRes = await request(app).get('/api/v1/auth/me');
    expect(unauthRes.status).toBe(401);

    // 2. Register a new researcher account
    const agent = request.agent(app);
    const regRes = await agent.post('/api/v1/auth/register').send({
      fullName: 'Priya Nair',
      email: 'priya@equitygrid.test',
      password: 'Password123',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.email).toBe('priya@equitygrid.test');
    expect(regRes.headers['set-cookie'].some((c) => c.startsWith('eg_access_token=') && c.includes('HttpOnly'))).toBe(true);

    // Extract CSRF cookie for mutating requests
    const csrfCookie = regRes.headers['set-cookie'].find((c) => c.startsWith('eg_csrf_token='));
    const csrfToken = decodeURIComponent(csrfCookie.split(';')[0].split('=')[1]);

    // 3. Authenticated GET /me succeeds
    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.fullName).toBe('Priya Nair');

    // 4. CSRF check blocks mutating request without X-CSRF-Token
    const noCsrfRes = await agent.post('/api/v1/watchlists').send({ name: 'India Tech' });
    expect(noCsrfRes.status).toBe(403);

    // 5. Watchlist creation succeeds with valid CSRF token
    const wlRes = await agent
      .post('/api/v1/watchlists')
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'India Tech' });
    expect(wlRes.status).toBe(201);
    expect(wlRes.body.data.watchlist.name).toBe('India Tech');

    // 6. RBAC blocks non-admin USER from /api/v1/admin/users
    const adminRes = await agent.get('/api/v1/admin/users');
    expect(adminRes.status).toBe(403);

    // 7. Logout revokes session and clears cookies
    const logoutRes = await agent.post('/api/v1/auth/logout').set('X-CSRF-Token', csrfToken);
    expect(logoutRes.status).toBe(200);

    const postLogoutMe = await agent.get('/api/v1/auth/me');
    expect(postLogoutMe.status).toBe(401);

    // 8. Re-login with valid credentials works; invalid password rejected
    const badLogin = await agent.post('/api/v1/auth/login').send({
      email: 'priya@equitygrid.test',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'https://equity-grid.vercel.app')
      .set('X-Forwarded-Proto', 'https')
      .send({
        email: 'priya@equitygrid.test',
        password: 'Password123',
      });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.headers['access-control-allow-origin']).toBe('https://equity-grid.vercel.app');
    expect(goodLogin.headers['access-control-allow-credentials']).toBe('true');
    expect(goodLogin.headers['set-cookie'].some((c) => c.includes('SameSite=None') && c.includes('Secure'))).toBe(true);
    expect(goodLogin.body.data.accessToken).toBeTruthy();

    // 9. Bearer fallback works without any cookies (e.g. strict 3rd-party cookie blocking browsers)
    const bearerMe = await request(app)
      .get('/api/v1/auth/me')
      .set('Origin', 'https://equity-grid-preview.vercel.app')
      .set('Authorization', `Bearer ${goodLogin.body.data.accessToken}`);
    expect(bearerMe.status).toBe(200);
    expect(bearerMe.body.data.user.email).toBe('priya@equitygrid.test');
    expect(bearerMe.headers['access-control-allow-origin']).toBe('https://equity-grid-preview.vercel.app');
  });
});
