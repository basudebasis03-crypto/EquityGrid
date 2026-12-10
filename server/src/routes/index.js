import { Router } from 'express';
import { healthController } from '../controllers/healthController.js';
import { researchController } from '../controllers/researchController.js';
import { userController } from '../controllers/userController.js';
import { authenticateRequired } from '../middleware/authMiddleware.js';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import {
  createCompaniesRouter,
  createFilingsRouter,
  createFinancialsRouter,
  createMarketRouter,
  createStocksRouter,
} from './marketRoutes.js';
import newsRoutes from './newsRoutes.js';
import researchRoutes from './researchRoutes.js';
import chatRoutes from './chatRoutes.js';
import { createPortfolioRouter, createWatchlistRouter } from './watchlistRoutes.js';
import adminRoutes from './adminRoutes.js';

const apiV1 = Router();

apiV1.get('/health', healthController.getHealth);
apiV1.use('/auth', authRoutes);
apiV1.use('/profile', userRoutes);
apiV1.use('/users', userRoutes);
apiV1.use('/market', createMarketRouter());
apiV1.use('/stocks', createStocksRouter());
apiV1.use('/companies', createCompaniesRouter());
apiV1.use('/financials', createFinancialsRouter());
apiV1.use('/filings', createFilingsRouter());
apiV1.use('/news', newsRoutes);
apiV1.use('/research', researchRoutes);
apiV1.use('/chat', chatRoutes);
apiV1.get('/agents/status', researchController.getAgentsStatus);
apiV1.get('/agents/guidance', researchController.getGuidance);
apiV1.use('/watchlists', createWatchlistRouter());
apiV1.use('/portfolio', createPortfolioRouter());
apiV1.get('/notifications', authenticateRequired, userController.listNotifications);
apiV1.patch('/notifications/:id/read', authenticateRequired, userController.markNotificationRead);
apiV1.use('/admin', adminRoutes);

export default apiV1;
