import { Router } from 'express';
import { marketController } from '../controllers/marketController.js';

export function createMarketRouter() {
  const router = Router();
  router.get('/overview', marketController.getOverview);
  router.get('/search', marketController.searchCompanies);
  router.get('/quote/:symbol', marketController.getStock);
  router.get('/history/:symbol', marketController.getStockHistory);
  router.get('/fundamentals/:symbol', marketController.getFinancials);
  router.get('/macro', marketController.getMacro);
  router.get('/data-sources', marketController.getDataSources);
  return router;
}

export function createStocksRouter() {
  const router = Router();
  router.get('/', marketController.getOverview);
  router.get('/:symbol', marketController.getStock);
  return router;
}

export function createCompaniesRouter() {
  const router = Router();
  router.get('/search', marketController.searchCompanies);
  router.get('/compare', marketController.compareCompanies);
  router.get('/:symbol', marketController.getStock);
  return router;
}

export function createFinancialsRouter() {
  const router = Router();
  router.get('/:symbol', marketController.getFinancials);
  return router;
}

export function createFilingsRouter() {
  const router = Router();
  router.get('/:symbol', marketController.getFilings);
  return router;
}
