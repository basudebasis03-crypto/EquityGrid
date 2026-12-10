import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    channel: process.env.PW_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  },
  webServer: {
    command: 'node server/src/server.js',
    port: 4173,
    reuseExistingServer: !process.env.CI,
    timeout: 20000,
    env: {
      NODE_ENV: 'production',
      SERVER_PORT: '4173',
      CLIENT_URL: 'http://127.0.0.1:4173',
      APP_URL: 'http://127.0.0.1:4173',
      DATABASE_URL: process.env.DATABASE_URL || 'postgresql://equitygrid:dev@localhost:5432/equitygrid',
      DIRECT_URL: process.env.DIRECT_URL || process.env.DATABASE_URL || 'postgresql://equitygrid:dev@localhost:5432/equitygrid',
      JWT_SECRET: 'playwright-test-jwt-secret-at-least-32-chars',
      JWT_REFRESH_SECRET: 'playwright-test-refresh-secret-at-least-32-chars',
      COOKIE_SECRET: 'playwright-test-cookie-secret-at-least-32-chars',
      CSRF_SECRET: 'playwright-test-csrf-secret-at-least-32-chars',
    },
  },
});
