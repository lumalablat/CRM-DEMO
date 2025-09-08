import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import * as sagController from '../controllers/sagIntegration.controller.js';

const router = express.Router();

// Middleware para verificar que el usuario sea admin (solo para rutas de logs)
const requireAdmin = (req, res, next) => {
  if (!req.user || !req.user.roles || !req.user.roles.includes('admin')) {
    return res.status(403).json({
      success: false,
      message: 'Acceso denegado. Se requieren permisos de administrador.'
    });
  }
  next();
};

// Rutas públicas (para usuarios autenticados)
router.post('/integrate-client/:clientId', authenticateToken, sagController.integrateNewClient);

// Rutas de administración (solo admins)
router.get('/logs', authenticateToken, requireAdmin, sagController.getLogs);
router.get('/logs/:logId', authenticateToken, requireAdmin, sagController.getLogDetail);
router.post('/logs/:logId/retry', authenticateToken, requireAdmin, sagController.retryIntegration);
router.get('/stats', authenticateToken, requireAdmin, sagController.getStats);

export default router;
