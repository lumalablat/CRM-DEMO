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

// Exportar cotizaciones a Excel (debe estar antes de /:id)
router.get('/export/excel', quotesStoreController.exportQuotes);

// Obtener historial de versiones de una cotización (debe estar antes de /:id)
router.get('/:id/versions', quotesStoreController.getQuoteVersionHistory);

// Obtener una versión específica de una cotización
router.get('/:id/version/:versionId', quotesStoreController.getQuoteVersion);

// Obtener una cotización específica
router.get('/:id', quotesStoreController.getQuote);

// Obtener productos de una cotización específica
router.get('/:id/products', quotesStoreController.getQuoteProducts);

// Descargar PDF de cotización
router.get('/:id/pdf', quotesStoreController.downloadQuotePDF);

// Crear nueva cotización
router.post('/', quotesStoreController.createQuote);

// Actualizar cotización existente
router.put('/:id', quotesStoreController.updateQuote);

// Anular cotización (solo admins)
router.put('/:id/anular', authorize('admin'), quotesStoreController.anularQuote);

// Revertir anulación de cotización (solo admins)
router.put('/:id/revertir-anulacion', authorize('admin'), quotesStoreController.revertirAnulacion);

// Convertir cotización a pedido (solo admins)
router.post('/:id/convert-to-order', authorize('admin'), async (req, res) => {
  const ordersStoreController = await import('../controllers/ordersStore.controller.js');
  ordersStoreController.convertQuoteToOrder(req, res);
});

// Endpoint temporal para migración de posicion
router.post('/migrate-posicion', quotesStoreController.addPosicionField);

export default router;