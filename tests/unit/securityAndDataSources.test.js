import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../../server/src/security/password.js';
import { signAccessToken, verifyAccessToken } from '../../server/src/security/jwt.js';
import { generateCsrfToken, verifyCsrfToken } from '../../server/src/security/csrf.js';
import { resolveCookieSecurity } from '../../server/src/security/cookies.js';
import { detectDuplicates } from '../../server/src/data-sources/openNewsSource.js';
import { fetchFredSeries } from '../../server/src/data-sources/fredSource.js';

describe('Security & Data-Source Helpers', () => {
  it('hashes and verifies passwords with bcrypt without storing plain text', async () => {
    const plain = 'ResearchPass123';
    const hash = await hashPassword(plain);
    expect(hash).not.toEqual(plain);
    expect(hash.startsWith('$2')).toBe(true);
    expect(await verifyPassword(plain, hash)).toBe(true);
    expect(await verifyPassword('WrongPass123', hash)).toBe(false);
  });

  it('signs and verifies JWT access tokens', () => {
    const token = signAccessToken({ sub: 'user-1', email: 'test@equitygrid.local', role: 'USER' });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('user-1');
    expect(decoded.role).toBe('USER');
  });

  it('generates and verifies HMAC-signed CSRF tokens', () => {
    const token = generateCsrfToken();
    expect(verifyCsrfToken(token)).toBe(true);
    expect(verifyCsrfToken(`${token}tampered`)).toBe(false);
  });

  it('detects duplicate news articles by hash and token overlap', () => {
    const deduped = detectDuplicates([
      { id: 'a1', headline: 'Apple Services revenue climbs 12% in Q3', source: 'SEC' },
      { id: 'a2', headline: 'Apple Services revenue climbs 12% in Q3', source: 'SEC' },
    ]);
    expect(deduped[0].duplicateOfId).toBeNull();
    expect(deduped[1].duplicateOfId).not.toBeNull();
  });

  it('refuses to fabricate FRED macro data when FRED_API_KEY is missing', async () => {
    const prev = process.env.FRED_API_KEY;
    delete process.env.FRED_API_KEY;
    const res = await fetchFredSeries('FEDFUNDS');
    expect(res.available).toBe(false);
    expect(res.observations).toEqual([]);
    if (prev) process.env.FRED_API_KEY = prev;
  });

  it('sets SameSite=None and Secure=true cookies for HTTPS cross-origin Vercel deployments', () => {
    const mockHttpsReq = {
      secure: true,
      get: (h) => (h.toLowerCase() === 'origin' ? 'https://equity-grid.vercel.app' : 'https'),
    };
    const crossSite = resolveCookieSecurity(mockHttpsReq);
    expect(crossSite).toEqual({ secure: true, sameSite: 'none' });

    const localHttpReq = {
      secure: false,
      get: () => '',
    };
    const localSite = resolveCookieSecurity(localHttpReq);
    expect(localSite).toEqual({ secure: false, sameSite: 'lax' });
  });
});
