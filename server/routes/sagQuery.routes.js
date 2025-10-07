import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { sagQueryController } from '../controllers/sagQuery.controller.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

// Rutas para consultas SAG
router.get('/espacios', sagQueryController.getEspacios);
router.get('/articulos/codigos', sagQueryController.getArticulosCodigos);
router.get('/articulos/descripcion', sagQueryController.getArticulosPorDescripcion);
router.get('/articulos/descripcion/:codigo', sagQueryController.getArticuloDescripcion);
router.get('/articulos/componentes/:codigo', sagQueryController.getArticuloComponentes);
router.get('/articulos/precio/:codigo', sagQueryController.calcularPrecioProducto);

export default router;

