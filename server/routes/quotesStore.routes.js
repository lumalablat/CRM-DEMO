import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import * as quotesStoreController from '../controllers/quotesStore.controller.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

// Obtener cotizaciones con filtros y paginación
router.get('/', quotesStoreController.getQuotes);

// Obtener estadísticas de cotizaciones
router.get('/stats', quotesStoreController.getStats);

// Obtener opciones para filtros
router.get('/filter-options', quotesStoreController.getFilterOptions);

// Obtener opciones para formulario de creación
router.get('/tipos-referidos', quotesStoreController.getTiposReferidos);
router.get('/referidos', quotesStoreController.getReferidos);
router.get('/formas-pago', quotesStoreController.getFormasPago);
router.get('/tipos-inmueble', quotesStoreController.getTiposInmueble);

// Crear nueva cotización
router.post('/', quotesStoreController.createQuote);

// Exportar cotizaciones a Excel
router.get('/export/excel', quotesStoreController.exportQuotes);

// Anular cotización (solo admins)
router.put('/:id/anular', authorize('admin'), quotesStoreController.anularQuote);

export default router;