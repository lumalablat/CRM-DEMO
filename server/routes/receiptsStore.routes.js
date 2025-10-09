import express from 'express';
import { authenticate } from '../middleware/auth.js';
import * as cashReceiptsStoreController from '../controllers/cashReceiptsStore.controller.js';

const router = express.Router();
router.use(authenticate);

// Rutas para recibos de caja tienda
router.get('/', cashReceiptsStoreController.getReceipts);
router.post('/', cashReceiptsStoreController.createReceipt);
router.get('/stats', cashReceiptsStoreController.getStats);
router.get('/filter-options', cashReceiptsStoreController.getFilterOptions);
router.get('/tipos-transaccion', cashReceiptsStoreController.getTiposTransaccion);
router.get('/entidades-origen', cashReceiptsStoreController.getEntidadesOrigen);
router.get('/export', cashReceiptsStoreController.exportReceipts);
router.get('/:id', cashReceiptsStoreController.getReceipt);

export default router;
