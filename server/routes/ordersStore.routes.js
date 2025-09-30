import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import * as ordersStoreController from '../controllers/ordersStore.controller.js';

const router = express.Router();
router.use(authenticate);

// Obtener pedidos con filtros y paginación
router.get('/', ordersStoreController.getOrders);

// Obtener estadísticas de pedidos
router.get('/stats', ordersStoreController.getStats);

// Obtener un pedido específico
router.get('/:id', ordersStoreController.getOrder);

// Obtener productos de un pedido
router.get('/:id/products', ordersStoreController.getOrderProducts);

// Actualizar estado del pedido
router.put('/:id/status', authorize('admin'), ordersStoreController.updateOrderStatus);

export default router;
