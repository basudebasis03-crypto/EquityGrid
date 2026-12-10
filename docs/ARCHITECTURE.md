# EquityGrid System Architecture

EquityGrid is structured as a modular JavaScript (ES Modules) monorepo with separated AI, backend API, frontend web application, relational database schema, automated tests, and operational documentation.

## Workspace Layout

- `ai/` (`@equitygrid/ai`): LangGraph.js multi-agent financial research engine, configurable LLM provider adapters (Gemini, OpenAI-compatible), RAG chunker/retriever, citation claim verifier, and 10-step educational researcher guidance curriculum.
- `server/` (`@equitygrid/server`): Express.js REST v1 API server, Helmet/CORS/CSRF/rate-limit security middleware, JWT HTTP-only cookie authentication, Prisma repositories, ethical data-source adapters, Redis cache + BullMQ async job runner (with graceful in-memory fallback).
- `client/` (`@equitygrid/client`): React 19 + Vite + Tailwind CSS v4 + React Router + Recharts frontend preserving EquityGrid's monochrome & electric-cyan glassmorphic visual design.
- `prisma/`: PostgreSQL relational schema (`schema.prisma`), initial SQL migration (`migrations/20261210000000_init/migration.sql`), and development seed script (`seed.js`).
- `tests/`: Unit, API integration (Vitest + Supertest), and browser E2E (Playwright) test suites.
- `docs/`: Technical architecture, API documentation, database dictionary, AI agent orchestration, ethical data sources, security model, and deployment guide.

## Request & Data Flow

1. Client issues authenticated requests using `withCredentials: true` (HTTP-only `eg_access_token` / `eg_refresh_token` cookies) plus double-submit `X-CSRF-Token`.
2. Express validates request inputs via Zod (`validateBody`), applies role/permission checks (`rbacMiddleware`), and dispatches to domain services.
3. Market & filing services query PostgreSQL (via Prisma) and external open/licensed adapters (SEC EDGAR, OpenFIGI, FRED, GDELT, NSE/BSE disclosures, optional Alpha Vantage / Twelve Data) with caching in Redis.
4. AI research requests invoke `@equitygrid/ai`'s LangGraph workflow (`retrieveAndInspect -> specialists [5 parallel] -> verifyEvidence -> researchJudge`), saving reports, citations, agent runs, and risk assessments to PostgreSQL for signed-in users.
