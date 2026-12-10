import crypto from 'crypto';
import { env } from '../config/env.js';

export function generateCsrfToken() {
  const raw = crypto.randomBytes(24).toString('hex');
  const sig = crypto.createHmac('sha256', env.CSRF_SECRET).update(raw).digest('hex');
  return `${raw}.${sig}`;
}

export function verifyCsrfToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false;
  const [raw, sig] = token.split('.');
  if (!raw || !sig) return false;
  const expectedSig = crypto.createHmac('sha256', env.CSRF_SECRET).update(raw).digest('hex');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
