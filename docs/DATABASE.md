# EquityGrid PostgreSQL Database Architecture

Schema location: `prisma/schema.prisma`
Initial migration: `prisma/migrations/20261210000000_init/migration.sql`

## Relational Model Groups

1. **Identity & RBAC**: `User`, `UserProfile`, `UserPreference`, `Role`, `Permission`, `RolePermission`, `Session`, `PasswordResetToken`, `EmailVerificationToken`.
2. **Financial Market Research**: `Company`, `Stock`, `MarketData` (tracks `dataProvider`, `freshnessStatus`, `marketTimestamp`, `currency`), `FinancialStatement`, `CompanyFiling`, `MacroIndicator`.
3. **News Intelligence**: `NewsSource`, `NewsArticle` (content-hash deduplication & verification classification), `SavedArticle`.
4. **Watchlists & Hypothetical Portfolios**: `Watchlist`, `WatchlistItem`, `PortfolioSnapshot` (`isHypothetical` always explicit).
5. **Multi-Agent AI Research & Telemetry**: `ResearchSession`, `ResearchMessage`, `ResearchReport`, `AgentRun`, `AgentFinding`, `Citation`, `RiskAssessment`, `Notification`, `AuditLog`, `APIUsage`.

## Data Integrity & Isolation Rules

- User-owned records (`Watchlist`, `PortfolioSnapshot`, `ResearchSession`, `SavedArticle`, `Notification`) carry `userId` foreign keys with `onDelete: Cascade` and are always filtered by `req.user.id` in repository queries.
- Sensitive tokens (`Session.tokenHash`, `PasswordResetToken.tokenHash`, `EmailVerificationToken.tokenHash/otpCodeHash`) are SHA-256 hashed prior to persistence.
- `prisma/seed.js` seeds RBAC roles/permissions in all environments and clearly marks sample development equities (`isSeedData: true`, `dataProvider: 'SEED_REFERENCE'`) only outside `NODE_ENV=production`.
