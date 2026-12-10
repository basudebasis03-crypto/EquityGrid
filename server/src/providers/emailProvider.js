import axios from 'axios';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

/**
 * Modular email delivery adapter supporting Resend API, SMTP webhook, or explicit console logging in local dev.
 */
export async function sendTransactionalEmail({ to, subject, html, text }) {
  const provider = env.EMAIL_PROVIDER;

  if (provider === 'resend' && env.EMAIL_API_KEY) {
    await axios.post(
      'https://api.resend.com/emails',
      {
        from: env.EMAIL_FROM,
        to: [to],
        subject,
        html,
        text,
      },
      {
        headers: {
          Authorization: `Bearer ${env.EMAIL_API_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 8000,
      }
    );
    return { delivered: true, provider: 'resend' };
  }

  logger.info('Email queued in console preview mode (configure EMAIL_PROVIDER=resend + EMAIL_API_KEY for live delivery)', {
    to,
    subject,
  });

  return {
    delivered: false,
    provider: 'console',
    previewNote: 'Email provider not configured for live SMTP/API delivery; logged safely server-side.',
  };
}
