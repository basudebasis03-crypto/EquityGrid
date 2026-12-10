# EquityGrid — Multi-Agent AI Financial Research Platform

EquityGrid is a full-stack JavaScript (ES Modules) financial research and educational intelligence platform combining a React + Vite frontend, Express + PostgreSQL + Prisma + Redis/BullMQ backend, ethical open financial data integrations (SEC EDGAR, OpenFIGI, FRED, GDELT, NSE/BSE disclosures), and a 7-agent LangGraph.js AI research engine.

## Monorepo Structure

```text
EquityGrid/
├── ai/                 # @equitygrid/ai — 7-agent LangGraph orchestrator, RAG, LLM adapters, evaluator
├── client/             # @equitygrid/client — React 19 + Vite + Tailwind CSS v4 + React Router + Recharts
├── server/             # @equitygrid/server — Express REST v1 API, auth, security, open data adapters
├── prisma/             # PostgreSQL schema, SQL migrations, and dev seed script
├── tests/              # Unit, integration (Vitest + Supertest), and E2E (Playwright) tests
├── docs/               # Architecture, API, Database, AI Agents, Data Sources, Security, Deployment, Legal
├── docker-compose.yml  # Local PostgreSQL 16 + Redis 7 services
├── .env.example        # Safe environment template
└── package.json        # Root workspace scripts
```

## Quick Start (Local Development)

1. **Copy environment configuration**:
   ```bash
   cp .env.example .env
   ```
   Fill in `LLM_API_KEY` (or `GEMINI_API_KEY`), `FRED_API_KEY`, `SEC_USER_AGENT`, and secure secrets.

2. **Start PostgreSQL & Redis** (via Docker or local installations):
   ```bash
   docker compose up -d
   ```

3. **Install dependencies, generate Prisma client, run migrations & seed dev sample data**:
   ```bash
   npm install --legacy-peer-deps
   npm run prisma:generate
   npm run prisma:deploy
   npm run prisma:seed
   ```

4. **Start backend API (`http://localhost:4000`) & frontend (`http://localhost:5173`)**:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Run API + React Vite dev server concurrently
- `npm run build` — Build production frontend bundle (`client/dist`)
- `npm run start` — Start production Express server
- `npm run test` — Run unit and API integration tests (Vitest + Supertest)
- `npm run test:e2e` — Run Playwright browser E2E checks
- `npm run lint` — Run ESLint across `ai/`, `client/`, `server/`, `tests/`, and `prisma/`

## Documentation

- [System Architecture](docs/ARCHITECTURE.md)
- [REST API Documentation](docs/API_DOCUMENTATION.md) (Swagger UI at `/api/v1/docs`)
- [Database Schema](docs/DATABASE.md)
- [Multi-Agent AI Engine](docs/AI_AGENTS.md)
- [Ethical Data Sources & Licensing](docs/DATA_SOURCES.md)
- [Security & Compliance](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Financial Disclaimer](docs/FINANCIAL_DISCLAIMER.md)

> **Educational Research Only**: EquityGrid is not a registered investment adviser or research analyst (SEBI/SEC). Nothing on this platform constitutes personalized investment advice or guaranteed returns.
