import express from 'express';
import { authenticate } from '../middleware/auth.js';
import * as dashboardController from '../controllers/dashboard.controller.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

// Rutas para datos del dashboard
router.get('/timeline', dashboardController.getTimelineData);
router.get('/quotes-distribution', dashboardController.getQuotesDistribution);
router.get('/orders-distribution', dashboardController.getOrdersDistribution);
router.get('/uen-distribution', dashboardController.getUENDistribution);

export default router;

