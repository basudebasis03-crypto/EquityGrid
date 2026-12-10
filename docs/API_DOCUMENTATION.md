# EquityGrid REST API Documentation (`/api/v1`)

Interactive OpenAPI / Swagger UI is served at `GET /api/v1/docs` and the machine-readable specification at `GET /api/v1/openapi.json`.

## Response Envelope

Success responses return:
```json
{ "success": true, "data": { ... } }
```

Error responses return:
```json
{
  "success": false,
  "error": { "code": "ERROR_CODE", "message": "Human readable message", "details": [] }
}
```

## Endpoint Summary

| Group | Method & Path | Auth | Purpose |
|---|---|---|---|
| Health | `GET /api/v1/health` | Public | Reports service, PostgreSQL, Redis/memory cache, BullMQ, and AI provider readiness |
| Auth | `GET /api/v1/auth/csrf` | Public | Issues signed CSRF cookie + token |
| Auth | `POST /api/v1/auth/register` | Public | Creates user, hashes password with bcrypt, sends verification code, sets cookies |
| Auth | `POST /api/v1/auth/login` | Public | Authenticates user, sets HTTP-only access/refresh cookies |
| Auth | `POST /api/v1/auth/refresh` | Cookie | Rotates refresh token & issues fresh access token |
| Auth | `POST /api/v1/auth/logout` | Optional | Revokes session in DB and clears cookies |
| Auth | `GET /api/v1/auth/me` | Required | Returns current user DTO |
| Auth | `POST /api/v1/auth/verify-email` | Public | Verifies email via token or 6-digit OTP |
| Auth | `POST /api/v1/auth/forgot-password` | Public | Issues time-limited password reset token |
| Auth | `POST /api/v1/auth/reset-password` | Public | Resets password and revokes active sessions |
| Profile | `GET / PATCH / DELETE /api/v1/profile` | Required | Read/update profile or soft-delete account |
| Profile | `PATCH /api/v1/profile/preferences` | Required | Save theme, currency, default market, guidance level |
| Profile | `POST /api/v1/profile/change-password` | Required | Change password after verifying current password |
| Market | `GET /api/v1/market/overview` | Public | Indices, companies, quote provider status |
| Market | `GET /api/v1/market/macro` | Public | FRED macroeconomic indicators |
| Market | `GET /api/v1/market/data-sources` | Public | Provider licensing & attribution catalog |
| Stocks | `GET /api/v1/stocks/:symbol` | Public | Detailed quote, OHLCV series, OpenFIGI mapping |
| Companies | `GET /api/v1/companies/search?q=...` | Public | Search local companies & SEC ticker registry |
| Companies | `GET /api/v1/companies/compare?tickers=...` | Public | Side-by-side fundamental comparison |
| Financials | `GET /api/v1/financials/:symbol` | Public | Financial metrics + SEC EDGAR XBRL CompanyFacts |
| Filings | `GET /api/v1/filings/:symbol` | Public | SEC EDGAR submissions & NSE/BSE official disclosures |
| News | `GET /api/v1/news` | Public | Verified filings, GDELT open news, rumour audit, pagination |
| News | `GET / POST / DELETE /api/v1/news/saved` | Required | Manage saved articles |
| Research | `POST /api/v1/research` | Optional | Run 7-agent LangGraph financial research report |
| Research | `GET /api/v1/research/sessions` | Required | Retrieve persisted research sessions & reports |
| Research | `GET /api/v1/research/guidance?level=...` | Public | Retrieve 10-step educational research guide |
| Watchlists | `GET / POST / DELETE /api/v1/watchlists` | Required | Create/manage multiple user watchlists |
| Portfolio | `GET / POST /api/v1/portfolio` | Required | Hypothetical paper portfolio snapshots |
| Admin | `GET /api/v1/admin/users`, `/metrics` | Admin | RBAC-protected platform administration |
