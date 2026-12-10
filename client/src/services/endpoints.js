import { apiClient } from './apiClient.js';

export const authApi = {
  getCsrf: () => apiClient.get('/auth/csrf').then((r) => r.data.data),
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data.data),
  session: () => apiClient.get('/auth/session').then((r) => r.data.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data.data),
  resendVerification: (email) =>
    apiClient.post('/auth/resend-verification', { email }).then((r) => r.data.data),
  verifyEmail: (payload) => apiClient.post('/auth/verify-email', payload).then((r) => r.data.data),
  forgotPassword: (email) =>
    apiClient.post('/auth/forgot-password', { email }).then((r) => r.data.data),
  resetPassword: (payload) =>
    apiClient.post('/auth/reset-password', payload).then((r) => r.data.data),
  googleStatus: () => apiClient.get('/auth/google/status').then((r) => r.data.data),
  updateProfile: (payload) => apiClient.patch('/profile', payload).then((r) => r.data.data),
  updatePreferences: (payload) =>
    apiClient.patch('/profile/preferences', payload).then((r) => r.data.data),
  changePassword: (payload) =>
    apiClient.post('/profile/change-password', payload).then((r) => r.data.data),
  deleteAccount: () => apiClient.delete('/profile').then((r) => r.data.data),
};

export const marketApi = {
  getOverview: (params) => apiClient.get('/market/overview', { params }).then((r) => r.data.data),
  searchCompanies: (q) => apiClient.get('/companies/search', { params: { q } }).then((r) => r.data.data),
  compareCompanies: (tickers) =>
    apiClient.get('/companies/compare', { params: { tickers: tickers.join(',') } }).then((r) => r.data.data),
  getStock: (symbol) => apiClient.get(`/stocks/${encodeURIComponent(symbol)}`).then((r) => r.data.data),
  getHistory: (symbol, timeframe = '1Y') =>
    apiClient
      .get(`/market/history/${encodeURIComponent(symbol)}`, { params: { timeframe } })
      .then((r) => r.data.data),
  getFilings: (symbol) => apiClient.get(`/filings/${encodeURIComponent(symbol)}`).then((r) => r.data.data),
  getFinancials: (symbol) => apiClient.get(`/financials/${encodeURIComponent(symbol)}`).then((r) => r.data.data),
  getMacro: () => apiClient.get('/market/macro').then((r) => r.data.data),
  getDataSources: () => apiClient.get('/market/data-sources').then((r) => r.data.data),
};

export const newsApi = {
  list: (params) => apiClient.get('/news', { params }).then((r) => r.data.data),
  getById: (id) => apiClient.get(`/news/${encodeURIComponent(id)}`).then((r) => r.data.data),
  getResearch: (id) => apiClient.get(`/news/${encodeURIComponent(id)}/research`).then((r) => r.data.data),
  getRelated: (id) => apiClient.get(`/news/${encodeURIComponent(id)}/related`).then((r) => r.data.data),
  askAssistant: (id, payload) =>
    apiClient.post(`/news/${encodeURIComponent(id)}/ask`, payload).then((r) => r.data.data),
  bookmark: (id) => apiClient.post(`/news/${encodeURIComponent(id)}/bookmark`).then((r) => r.data.data),
  listSaved: () => apiClient.get('/news/saved').then((r) => r.data.data),
  saveArticle: (article) => apiClient.post('/news/saved', article).then((r) => r.data.data),
  removeSaved: (articleId) => apiClient.delete(`/news/saved/${encodeURIComponent(articleId)}`).then((r) => r.data.data),
};

export const researchApi = {
  run: (payload) => apiClient.post('/research', payload).then((r) => r.data.data),
  forecast: (symbol) => apiClient.post('/research/forecast', { symbol }).then((r) => r.data.data),
  getReport: (id) => apiClient.get(`/research/report/${encodeURIComponent(id)}`).then((r) => r.data.data),
  listSessions: () => apiClient.get('/research/sessions').then((r) => r.data.data),
  getGuidance: (level) => apiClient.get('/research/guidance', { params: { level } }).then((r) => r.data.data),
  getAgentsStatus: () => apiClient.get('/agents/status').then((r) => r.data.data),
};

export const chatApi = {
  sendMessage: (payload) => apiClient.post('/chat/message', payload).then((r) => r.data.data),
  history: () => apiClient.get('/chat/history').then((r) => r.data.data),
  uploadImage: ({ file, imageBase64, imageMimeType, fileName, kind = 'IMAGE', sessionId, onUploadProgress }) => {
    if (file) {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('kind', kind);
      if (sessionId) formData.append('sessionId', sessionId);
      return apiClient
        .post('/chat/upload-image', formData, {
          onUploadProgress,
        })
        .then((r) => r.data.data);
    }
    return apiClient
      .post('/chat/upload-image', { imageBase64, imageMimeType, fileName, kind, sessionId })
      .then((r) => r.data.data);
  },
  uploadDocument: ({ file, sessionId, onUploadProgress }) => {
    const formData = new FormData();
    formData.append('document', file);
    if (sessionId) formData.append('sessionId', sessionId);
    return apiClient
      .post('/chat/upload-document', formData, {
        onUploadProgress,
      })
      .then((r) => r.data.data);
  },
  analyzeImage: (payload) => apiClient.post('/chat/analyze-image', payload).then((r) => r.data.data),
  deleteAttachment: (id) =>
    apiClient.delete(`/chat/attachments/${encodeURIComponent(id)}`).then((r) => r.data.data),
};

export const watchlistApi = {
  list: () => apiClient.get('/watchlists').then((r) => r.data.data),
  create: (payload) => apiClient.post('/watchlists', payload).then((r) => r.data.data),
  addItem: (watchlistId, payload) =>
    apiClient.post(`/watchlists/${watchlistId}/items`, payload).then((r) => r.data.data),
  removeItem: (watchlistId, itemId) =>
    apiClient.delete(`/watchlists/${watchlistId}/items/${itemId}`).then((r) => r.data.data),
  removeWatchlist: (watchlistId) =>
    apiClient.delete(`/watchlists/${watchlistId}`).then((r) => r.data.data),
  getPortfolio: () => apiClient.get('/portfolio').then((r) => r.data.data),
  savePortfolioSnapshot: (snapshot) =>
    apiClient.post('/portfolio/snapshots', snapshot).then((r) => r.data.data),
};
