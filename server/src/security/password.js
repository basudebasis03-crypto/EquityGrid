import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

export async function hashPassword(plainText) {
  const rounds = Number(env.BCRYPT_ROUNDS || 10);
  return bcrypt.hash(plainText, rounds);
}

export async function verifyPassword(plainText, passwordHash) {
  if (!plainText || !passwordHash) return false;
  return bcrypt.compare(plainText, passwordHash);
}
