# EquityGrid Security & Compliance Architecture

## Authentication & Session Controls

- **Password Hashing**: `bcryptjs` with configurable work factor (`BCRYPT_ROUNDS`, default `10`, recommended `12` in production). Plain-text passwords are never stored or logged.
- **Token Architecture**: Short-lived JWT access tokens (`15m`) + rotating 7-day refresh tokens (`eg_access_token`, `eg_refresh_token`) stored in `httpOnly`, `sameSite=lax`, and production `secure` cookies.
- **Session Revocation**: Refresh tokens are SHA-256 hashed (`Session.tokenHash`) in PostgreSQL and revoked immediately on logout, password reset, password change, or account deletion.
- **CSRF Protection**: Double-submit HMAC-signed `eg_csrf_token` cookie validated against `X-CSRF-Token` header on mutating cookie-authenticated requests using constant-time `crypto.timingSafeEqual`.

## Transport, Input & Abuse Protections

- **Helmet**: Security HTTP headers applied globally (`helmet()`).
- **Strict CORS Allowlist**: Only explicitly configured `CLIENT_URL` and `APP_URL` origins are permitted with `credentials: true`.
- **Rate Limiting**: Tiered `express-rate-limit` limits on `/api` (120/min), `/api/v1/auth/*` (12 per 15 min brute-force guard), and `/api/v1/research` (25 per 15 min).
- **Zod Input Validation**: All request payloads and environment variables are validated before execution.
- **SQL Injection & XSS Mitigation**: Parameterized Prisma ORM queries throughout; secret keys redacted in structured logs (`logger.js`).
- **RBAC**: `requireRole(['ADMIN'])` and `requirePermission(...)` enforce strict admin vs. researcher boundaries.
- **Regulatory Readiness**: Educational and research disclosures clearly distinguish analytical tools from SEBI/SEC registered investment advisory.
