export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'EquityGrid Financial Research Platform API',
    version: '1.0.0',
    description:
      'REST API v1 for EquityGrid authentication, ethical financial data aggregation, news intelligence, watchlists, hypothetical paper portfolio analytics, and 7-agent AI financial research.',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'EquityGrid API v1',
    },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'eg_access_token',
      },
      csrfToken: {
        type: 'apiKey',
        in: 'header',
        name: 'X-CSRF-Token',
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Platform health status',
        responses: { 200: { description: 'Service, DB, Cache, Queue, and AI status' } },
      },
    },
    '/auth/csrf': {
      get: { summary: 'Obtain double-submit CSRF cookie and token', responses: { 200: { description: 'CSRF token' } } },
    },
    '/auth/register': {
      post: { summary: 'Register a new user account', responses: { 201: { description: 'Account created' }, 409: { description: 'Email exists' } } },
    },
    '/auth/login': {
      post: { summary: 'Sign in with email & password (sets HTTP-only JWT cookies)', responses: { 200: { description: 'Authenticated' }, 401: { description: 'Invalid credentials' } } },
    },
    '/auth/logout': {
      post: { summary: 'Revoke session and clear cookies', responses: { 200: { description: 'Logged out' } } },
    },
    '/auth/me': {
      get: { summary: 'Get authenticated user profile', security: [{ cookieAuth: [] }], responses: { 200: { description: 'Current user' }, 401: { description: 'Unauthorized' } } },
    },
    '/auth/forgot-password': {
      post: { summary: 'Request password reset email', responses: { 200: { description: 'Reset initiated' } } },
    },
    '/auth/reset-password': {
      post: { summary: 'Complete password reset with token', responses: { 200: { description: 'Password reset' } } },
    },
    '/market/overview': {
      get: { summary: 'Get indices, companies, and freshness metadata', responses: { 200: { description: 'Market overview' } } },
    },
    '/market/macro': {
      get: { summary: 'Get FRED macroeconomic series', responses: { 200: { description: 'Macro indicators' } } },
    },
    '/market/data-sources': {
      get: { summary: 'List integrated open and licensed data sources & licensing rules', responses: { 200: { description: 'Data sources catalog' } } },
    },
    '/stocks/{symbol}': {
      get: { summary: 'Get detailed quote, chart series, and OpenFIGI mapping for ticker', responses: { 200: { description: 'Stock details' }, 404: { description: 'Not found' } } },
    },
    '/companies/search': {
      get: { summary: 'Search companies by ticker or name across local catalog and SEC registry', responses: { 200: { description: 'Matching companies' } } },
    },
    '/companies/compare': {
      get: { summary: 'Compare multiple companies side by side', responses: { 200: { description: 'Company comparison' } } },
    },
    '/financials/{symbol}': {
      get: { summary: 'Get financial snapshot and SEC EDGAR XBRL facts', responses: { 200: { description: 'Financial metrics' } } },
    },
    '/filings/{symbol}': {
      get: { summary: 'Get official SEC EDGAR / NSE / BSE filings for ticker', responses: { 200: { description: 'Filings list' } } },
    },
    '/news': {
      get: { summary: 'List market news with verification status, rumour filter, and duplicate detection', responses: { 200: { description: 'Paginated news list' } } },
    },
    '/research': {
      post: { summary: 'Execute 7-agent AI financial research pipeline with verified citations', responses: { 200: { description: 'Structured multi-agent research report' } } },
    },
    '/research/sessions': {
      get: { summary: 'List authenticated user saved research sessions', security: [{ cookieAuth: [] }], responses: { 200: { description: 'Research sessions' } } },
    },
    '/research/guidance': {
      get: { summary: 'Get 10-step educational financial research guide by level (BEGINNER/INTERMEDIATE/ADVANCED)', responses: { 200: { description: 'Educational guidance curriculum' } } },
    },
    '/watchlists': {
      get: { summary: 'List user watchlists', security: [{ cookieAuth: [] }], responses: { 200: { description: 'Watchlists' } } },
      post: { summary: 'Create user watchlist', security: [{ cookieAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/portfolio': {
      get: { summary: 'Get hypothetical paper portfolio snapshots', security: [{ cookieAuth: [] }], responses: { 200: { description: 'Hypothetical portfolio' } } },
    },
    '/admin/users': {
      get: { summary: 'List platform users (Admin only)', security: [{ cookieAuth: [] }], responses: { 200: { description: 'Paginated users' }, 403: { description: 'Forbidden' } } },
    },
  },
};
