import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import * as cleanupController from '../controllers/cleanup.controller.js';

const router = express.Router();

// Todas las rutas requieren autenticación y permisos de admin
router.use(authenticate);
router.use(authorize('admin'));

// Ejecutar limpieza manual
router.post('/perform', cleanupController.performCleanup);

// Obtener estadísticas de limpieza
router.get('/stats', cleanupController.getCleanupStats);

// Obtener logs de limpieza
router.get('/logs', cleanupController.getCleanupLogs);

export default router;
