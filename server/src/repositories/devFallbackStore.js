import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deriveInitials } from '../models/dtoTransformers.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_PATH = path.resolve(__dirname, '..', '..', '..', '.equitygrid-dev-auth.json');

const ROLES = {
  USER: {
    id: 'dev-role-user',
    name: 'USER',
    permissions: [
      { permission: { code: 'research:run' } },
      { permission: { code: 'watchlist:manage' } },
      { permission: { code: 'news:read' } },
    ],
  },
  ADMIN: {
    id: 'dev-role-admin',
    name: 'ADMIN',
    permissions: [
      { permission: { code: 'admin:users' } },
      { permission: { code: 'research:run' } },
      { permission: { code: 'watchlist:manage' } },
      { permission: { code: 'news:read' } },
    ],
  },
};

function createEmptyState() {
  return {
    users: [],
    sessions: [],
    verificationTokens: [],
    resetTokens: [],
    watchlists: [],
    portfolioSnapshots: [],
    researchSessions: [],
    savedNews: [],
    uploadedFiles: [],
    newsResearches: [],
  };
}

let stateCache = null;
let fallbackWarned = false;

function loadState() {
  if (stateCache) return stateCache;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
      stateCache = { ...createEmptyState(), ...parsed };
      return stateCache;
    }
  } catch {
    // ignore corrupt dev cache and reinitialize cleanly
  }
  stateCache = createEmptyState();
  return stateCache;
}

function saveState() {
  const state = loadState();
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    logger.warn('Failed to persist local dev store', { error: err.message });
  }
}

export function noteDevFallbackActive(scope = 'auth') {
  if (!fallbackWarned) {
    fallbackWarned = true;
    logger.warn('PostgreSQL unavailable in development; using local JSON persistence store', {
      scope,
      storeFile: '.equitygrid-dev-auth.json',
    });
  }
}

function hydrateUser(user) {
  if (!user) return null;
  return {
    ...user,
    role: ROLES[user.roleName] || ROLES.USER,
  };
}

export const devFallbackStore = {
  findByEmail(email) {
    const clean = String(email || '').toLowerCase();
    const user = loadState().users.find((u) => u.email === clean);
    return hydrateUser(user);
  },

  findById(id) {
    const user = loadState().users.find((u) => u.id === id);
    return hydrateUser(user);
  },

  createUser({ email, passwordHash, fullName, experienceLevel = 'BEGINNER', roleName = 'USER', emailVerified = false }) {
    const state = loadState();
    const now = new Date().toISOString();
    const cleanEmail = String(email).toLowerCase();
    const role = ROLES[roleName] || ROLES.USER;
    const user = {
      id: `dev-u-${crypto.randomUUID()}`,
      email: cleanEmail,
      passwordHash,
      roleId: role.id,
      roleName: role.name,
      status: 'ACTIVE',
      emailVerified,
      emailVerifiedAt: emailVerified ? now : null,
      createdAt: now,
      lastLoginAt: null,
      profile: {
        fullName,
        initials: deriveInitials(fullName, cleanEmail),
        bio: '',
        experienceLevel,
        country: 'US',
        subscriptionTier: 'FREE',
        monthlyAiLimit: 50,
      },
      preferences: {
        theme: 'dark',
        currency: 'USD',
        defaultMarket: 'GLOBAL',
        guidanceLevel: experienceLevel,
        hideFlaggedRumours: false,
        emailNotifications: true,
      },
    };
    state.users.push(user);
    saveState();
    return hydrateUser(user);
  },

  updateLastLogin(userId) {
    const user = loadState().users.find((u) => u.id === userId);
    if (user) {
      user.lastLoginAt = new Date().toISOString();
      saveState();
    }
  },

  createSession({ userId, tokenHash, userAgent, ipAddress, expiresAt }) {
    const state = loadState();
    const session = {
      id: `dev-s-${crypto.randomUUID()}`,
      userId,
      tokenHash,
      userAgent: userAgent || null,
      ipAddress: ipAddress || null,
      expiresAt: new Date(expiresAt).toISOString(),
      revokedAt: null,
      createdAt: new Date().toISOString(),
    };
    state.sessions.push(session);
    saveState();
    return session;
  },

  findActiveSessionByHash(tokenHash) {
    const state = loadState();
    const now = Date.now();
    const session = state.sessions.find(
      (s) => s.tokenHash === tokenHash && !s.revokedAt && new Date(s.expiresAt).getTime() > now
    );
    if (!session) return null;
    const user = this.findById(session.userId);
    return user ? { ...session, user } : null;
  },

  revokeSessionByHash(tokenHash) {
    if (!tokenHash) return;
    const state = loadState();
    const now = new Date().toISOString();
    let changed = false;
    for (const s of state.sessions) {
      if (s.tokenHash === tokenHash && !s.revokedAt) {
        s.revokedAt = now;
        changed = true;
      }
    }
    if (changed) saveState();
  },

  revokeAllUserSessions(userId) {
    const state = loadState();
    const now = new Date().toISOString();
    for (const s of state.sessions) {
      if (s.userId === userId && !s.revokedAt) s.revokedAt = now;
    }
    saveState();
  },

  createVerificationToken({ userId, tokenHash, otpCodeHash, expiresAt }) {
    const state = loadState();
    const rec = {
      id: `dev-ev-${crypto.randomUUID()}`,
      userId,
      tokenHash,
      otpCodeHash,
      expiresAt: new Date(expiresAt).toISOString(),
      verifiedAt: null,
      createdAt: new Date().toISOString(),
    };
    state.verificationTokens.push(rec);
    saveState();
    return rec;
  },

  verifyEmailWithTokenOrOtp({ email, tokenHash, otpCodeHash }) {
    const state = loadState();
    const now = Date.now();
    const targetUser = email ? state.users.find((u) => u.email === email.toLowerCase()) : null;
    const record = [...state.verificationTokens]
      .reverse()
      .find(
        (t) =>
          !t.verifiedAt &&
          new Date(t.expiresAt).getTime() > now &&
          (!targetUser || t.userId === targetUser.id) &&
          ((tokenHash && t.tokenHash === tokenHash) || (otpCodeHash && t.otpCodeHash === otpCodeHash))
      );
    if (!record) return null;
    const isoNow = new Date().toISOString();
    record.verifiedAt = isoNow;
    const user = state.users.find((u) => u.id === record.userId);
    if (user) {
      user.emailVerified = true;
      user.emailVerifiedAt = isoNow;
    }
    saveState();
    return hydrateUser(user);
  },

  createPasswordResetToken({ userId, tokenHash, expiresAt }) {
    const state = loadState();
    const rec = {
      id: `dev-pr-${crypto.randomUUID()}`,
      userId,
      tokenHash,
      expiresAt: new Date(expiresAt).toISOString(),
      usedAt: null,
    };
    state.resetTokens.push(rec);
    saveState();
    return rec;
  },

  consumePasswordResetToken({ tokenHash, newPasswordHash }) {
    const state = loadState();
    const now = Date.now();
    const record = state.resetTokens.find(
      (t) => t.tokenHash === tokenHash && !t.usedAt && new Date(t.expiresAt).getTime() > now
    );
    if (!record) return null;
    record.usedAt = new Date().toISOString();
    const user = state.users.find((u) => u.id === record.userId);
    if (user) user.passwordHash = newPasswordHash;
    this.revokeAllUserSessions(record.userId);
    saveState();
    return record.userId;
  },

  updateProfile(userId, updates) {
    const state = loadState();
    const user = state.users.find((u) => u.id === userId);
    if (!user) return null;
    const nextName = updates.fullName ?? user.profile.fullName ?? user.email;
    user.profile = {
      ...user.profile,
      ...(updates.fullName !== undefined ? { fullName: updates.fullName, initials: deriveInitials(nextName, user.email) } : {}),
      ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
      ...(updates.experienceLevel !== undefined ? { experienceLevel: updates.experienceLevel } : {}),
      ...(updates.country !== undefined ? { country: updates.country } : {}),
    };
    saveState();
    return hydrateUser(user);
  },

  updatePreferences(userId, updates) {
    const state = loadState();
    const user = state.users.find((u) => u.id === userId);
    if (!user) return null;
    user.preferences = { ...user.preferences, ...updates };
    saveState();
    return hydrateUser(user);
  },

  updatePassword(userId, passwordHash) {
    const state = loadState();
    const user = state.users.find((u) => u.id === userId);
    if (!user) return null;
    user.passwordHash = passwordHash;
    saveState();
    return hydrateUser(user);
  },

  deleteAccount(userId) {
    const state = loadState();
    const user = state.users.find((u) => u.id === userId);
    if (user) {
      user.status = 'DELETED';
      user.deletedAt = new Date().toISOString();
      user.email = `deleted_${userId}@removed.equitygrid.local`;
      user.passwordHash = null;
    }
    this.revokeAllUserSessions(userId);
    saveState();
  },

  listUsers({ skip = 0, limit = 20 }) {
    const users = loadState().users.map(hydrateUser);
    return { items: users.slice(skip, skip + limit), total: users.length };
  },

  listWatchlists(userId) {
    return loadState().watchlists.filter((w) => w.userId === userId);
  },

  createWatchlist(userId, { name, description }) {
    const state = loadState();
    const wl = {
      id: `dev-wl-${crypto.randomUUID()}`,
      userId,
      name,
      description: description || '',
      items: [],
      createdAt: new Date().toISOString(),
    };
    state.watchlists.push(wl);
    saveState();
    return wl;
  },

  addWatchlistItem(userId, watchlistId, { symbol, exchange, notes }) {
    const state = loadState();
    const wl = state.watchlists.find((w) => w.id === watchlistId && w.userId === userId);
    if (!wl) return null;
    const cleanSymbol = symbol.toUpperCase();
    const existing = wl.items.find((i) => i.stock?.symbol === cleanSymbol);
    if (existing) {
      existing.notes = notes;
      saveState();
      return existing;
    }
    const item = {
      id: `dev-wli-${crypto.randomUUID()}`,
      watchlistId: wl.id,
      notes: notes || '',
      addedAt: new Date().toISOString(),
      stock: {
        id: `dev-stk-${cleanSymbol}`,
        symbol: cleanSymbol,
        exchange: (exchange || 'NASDAQ').toUpperCase(),
        company: { ticker: cleanSymbol, name: cleanSymbol, exchange: (exchange || 'NASDAQ').toUpperCase() },
      },
    };
    wl.items.unshift(item);
    saveState();
    return item;
  },

  removeWatchlistItem(userId, watchlistId, itemId) {
    const state = loadState();
    const wl = state.watchlists.find((w) => w.id === watchlistId && w.userId === userId);
    if (!wl) return false;
    const prevLen = wl.items.length;
    wl.items = wl.items.filter((i) => i.id !== itemId);
    if (wl.items.length !== prevLen) saveState();
    return wl.items.length !== prevLen;
  },

  deleteWatchlist(userId, watchlistId) {
    const state = loadState();
    const prevLen = state.watchlists.length;
    state.watchlists = state.watchlists.filter((w) => !(w.id === watchlistId && w.userId === userId));
    if (state.watchlists.length !== prevLen) saveState();
    return state.watchlists.length !== prevLen;
  },

  listPortfolioSnapshots(userId) {
    return loadState().portfolioSnapshots.filter((s) => s.userId === userId).slice(0, 25);
  },

  createPortfolioSnapshot(userId, snapshot) {
    const state = loadState();
    const rec = {
      id: `dev-ps-${crypto.randomUUID()}`,
      userId,
      name: snapshot.name || 'Hypothetical Paper Portfolio',
      cashUsd: snapshot.cashUsd,
      totalValueUsd: snapshot.totalValueUsd,
      holdingsJson: snapshot.holdingsJson,
      allocationJson: snapshot.allocationJson || null,
      maxDrawdownPct: snapshot.maxDrawdownPct ?? null,
      topSector: snapshot.topSector || null,
      topSectorPct: snapshot.topSectorPct ?? null,
      isHypothetical: true,
      snapshotDate: new Date().toISOString(),
    };
    state.portfolioSnapshots.unshift(rec);
    saveState();
    return rec;
  },

  listSavedNews(userId) {
    return loadState().savedNews.filter((n) => n.userId === userId);
  },

  saveNewsArticle(userId, article) {
    const state = loadState();
    const rec = {
      id: `dev-sn-${crypto.randomUUID()}`,
      userId,
      articleId: article.id || `art-${Date.now()}`,
      headline: article.headline,
      source: article.source || 'EquityGrid',
      originalUrl: article.originalUrl || null,
      ticker: article.ticker || null,
      savedAt: new Date().toISOString(),
    };
    state.savedNews = state.savedNews.filter((n) => !(n.userId === userId && n.articleId === rec.articleId));
    state.savedNews.unshift(rec);
    saveState();
    return rec;
  },

  removeSavedNews(userId, articleId) {
    const state = loadState();
    const prev = state.savedNews.length;
    state.savedNews = state.savedNews.filter((n) => !(n.userId === userId && (n.articleId === articleId || n.id === articleId)));
    if (state.savedNews.length !== prev) saveState();
    return state.savedNews.length !== prev;
  },

  listSessionsForUser(userId) {
    return loadState().researchSessions.filter((s) => s.userId === userId).slice(0, 40);
  },

  findReportByIdForUser(reportId, userId) {
    const sessions = loadState().researchSessions.filter((s) => s.userId === userId);
    for (const session of sessions) {
      const found = (session.reports || []).find((r) => r.id === reportId);
      if (found) return found;
    }
    return null;
  },

  saveReportWithTelemetry({ sessionId, userId, ticker, query, pipelineResult, experienceLevel }) {
    const state = loadState();
    const now = new Date().toISOString();
    let session = sessionId
      ? state.researchSessions.find((s) => s.id === sessionId && s.userId === userId)
      : null;

    if (!session) {
      const shortTitle = query.length > 36 ? `${query.slice(0, 34).trim()}…` : query;
      session = {
        id: `dev-rs-${crypto.randomUUID()}`,
        userId,
        title: shortTitle,
        category: /risk|drop|swing/i.test(query)
          ? 'Risk & Sector Checks'
          : /filing|rumour|verify|10-k|10-q/i.test(query)
            ? 'Filing Checks'
            : 'Stock Outlooks',
        ticker,
        experienceLevel: experienceLevel || 'BEGINNER',
        createdAt: now,
        updatedAt: now,
        reports: [],
      };
      state.researchSessions.unshift(session);
    } else {
      session.updatedAt = now;
    }

    const reportId = `dev-rr-${crypto.randomUUID()}`;
    const report = {
      id: reportId,
      sessionId: session.id,
      userId,
      ticker,
      query,
      headline: pipelineResult.headline,
      executiveSummary: pipelineResult.report?.executiveSummary || pipelineResult.finalAnswer,
      companyOverview: pipelineResult.report?.companyOverview || '',
      financialPerformance: pipelineResult.report?.financialPerformance || '',
      bullishAnalysis: pipelineResult.report?.bullishAnalysis || pipelineResult.debate?.bullAnalyst || '',
      bearishAnalysis: pipelineResult.report?.bearishAnalysis || pipelineResult.debate?.bearAnalyst || '',
      fundamentalAnalysis: pipelineResult.report?.fundamentalAnalysis || '',
      riskAssessmentText: pipelineResult.report?.riskAssessment || pipelineResult.debate?.riskMacroAuditor || '',
      newsAnalysis: pipelineResult.report?.relevantNews || '',
      indicatorsJson: pipelineResult.report?.importantIndicators || [],
      missingInformation: pipelineResult.report?.missingInformation || [],
      researchLimitations: pipelineResult.report?.researchLimitations || [],
      balancedConclusion: pipelineResult.report?.balancedConclusion || pipelineResult.finalAnswer,
      furtherResearchSuggestions: pipelineResult.report?.furtherResearchSuggestions || [],
      forecastJson: pipelineResult.forecast || null,
      debateJson: pipelineResult.debate || null,
      finalAnswer: pipelineResult.finalAnswer,
      citations: (pipelineResult.citedFilings || []).map((c) => ({
        id: `dev-cit-${crypto.randomUUID()}`,
        citationIndex: c.citationIndex,
        title: c.docName,
        sourceType: c.sourceType,
        sourceUrl: c.sourceUrl || null,
        publishedDate: c.date || null,
        dataProvider: c.dataProvider || 'EquityGrid',
        excerpt: c.passage,
      })),
      createdAt: now,
    };
    session.reports.push(report);
    saveState();
    return { reportId, sessionId: session.id };
  },

  saveUploadedFile({ userId, sessionId = null, kind = 'DOCUMENT', originalName, mimeType, sizeBytes, storagePath, sha256, extraction }) {
    const state = loadState();
    if (!Array.isArray(state.uploadedFiles)) state.uploadedFiles = [];
    const now = new Date().toISOString();
    const id = `dev-file-${crypto.randomUUID()}`;
    const record = {
      id,
      userId: userId || null,
      sessionId,
      kind,
      originalName,
      mimeType,
      sizeBytes,
      storagePath,
      sha256: sha256 || null,
      createdAt: now,
      extractions: extraction
        ? [
            {
              id: `dev-ext-${crypto.randomUUID()}`,
              fileId: id,
              extractionType: extraction.extractionType || 'TEXT',
              pageCount: extraction.pageCount ?? null,
              sheetNamesJson: extraction.sheetNamesJson || null,
              tablesJson: extraction.tablesJson || null,
              extractedText: extraction.extractedText || '',
              ocrUsed: Boolean(extraction.ocrUsed),
              status: extraction.status || 'COMPLETED',
              errorMessage: extraction.errorMessage || null,
              createdAt: now,
            },
          ]
        : [],
    };
    state.uploadedFiles.unshift(record);
    saveState();
    return record;
  },

  findUploadedFileById(id, userId = null) {
    const state = loadState();
    const file = (state.uploadedFiles || []).find((f) => f.id === id);
    if (!file) return null;
    if (userId && file.userId && file.userId !== userId) return null;
    return file;
  },

  listUploadedFiles(userId) {
    const state = loadState();
    return (state.uploadedFiles || []).filter((f) => f.userId === userId);
  },

  deleteUploadedFile(id, userId = null) {
    const state = loadState();
    const list = state.uploadedFiles || [];
    const idx = list.findIndex((f) => f.id === id && (!userId || !f.userId || f.userId === userId));
    if (idx === -1) return null;
    const [removed] = list.splice(idx, 1);
    saveState();
    return removed;
  },

  getNewsResearch(articleId) {
    const state = loadState();
    return (state.newsResearches || []).find((r) => r.articleId === articleId) || null;
  },

  saveNewsResearch(record) {
    const state = loadState();
    if (!Array.isArray(state.newsResearches)) state.newsResearches = [];
    const now = new Date().toISOString();
    const next = {
      id: `dev-nr-${crypto.randomUUID()}`,
      ...record,
      createdAt: now,
      updatedAt: now,
    };
    state.newsResearches = state.newsResearches.filter((r) => r.articleId !== record.articleId);
    state.newsResearches.unshift(next);
    saveState();
    return next;
  },
};
