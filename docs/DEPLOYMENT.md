# EquityGrid Production Deployment Guide

## Recommended Production Topology

- **Frontend (`client/`)**: Vercel (static Vite SPA build from `client/dist`)
- **Backend API (`server/` + `ai/`)**: Render or Railway (Node.js >= 20 service)
- **PostgreSQL**: Managed PostgreSQL (Neon, Supabase, Render Postgres, or RDS)
- **Redis**: Managed Redis (Upstash, Redis Cloud, or Render Key Value) for caching & BullMQ workers

## 1. Database Migration & Seeding

```bash
# Generate Prisma client
npm run prisma:generate

# Apply SQL migrations to managed PostgreSQL
npx prisma migrate deploy --schema=prisma/schema.prisma

# Optional: Seed RBAC roles & permissions (production mode skips sample equities)
NODE_ENV=production node prisma/seed.js
```

## 2. Backend Deployment (Render / Railway)

- Blueprint included at `render.yaml`.
- Build command: `npm install --legacy-peer-deps && npm run prisma:generate`
- Start command: `npm run start`
- Health check endpoint: `GET /api/v1/health`
- Required production environment variables:
  - `NODE_ENV=production`
  - `DATABASE_URL`
  - `REDIS_URL`
  - `JWT_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET`, `CSRF_SECRET` (32+ char random secrets)
  - `CLIENT_URL` (exact Vercel frontend origin for CORS allowlist)
  - `LLM_PROVIDER`, `LLM_API_KEY` (or `GEMINI_API_KEY`)
  - `SEC_USER_AGENT`, `FRED_API_KEY`
  - `EMAIL_PROVIDER=resend` + `EMAIL_API_KEY` + `EMAIL_FROM`

## 3. Frontend Deployment (Vercel)

- Config included at `vercel.json`.
- Root directory: `client` (or monorepo build `npm run build` outputting `client/dist`).
- Set `VITE_API_URL=https://api.yourdomain.com/api/v1`.

## 4. Backup & Recovery Recommendations

- Enable automated daily point-in-time PostgreSQL snapshots (minimum 7–30 day retention) on your managed database host.
- Test `pg_restore` against a staging database quarterly before relying on backups.
- Keep `prisma/migrations/` under Git version control; never run `prisma migrate reset` on production.
