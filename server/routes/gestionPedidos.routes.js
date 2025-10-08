import { Router } from 'express';
import * as gestionPedidosController from '../controllers/gestionPedidos.controller.js';

const router = Router();

/**
 * POST /api/gestion-pedidos/datos
 * Consulta datos de gestión de demanda
 * Ejecuta: DBA.sp_planeador_gestion_demanda_v2
 */
router.post('/datos', gestionPedidosController.consultarGestionDemanda);

/**
 * POST /api/gestion-pedidos/articulos
 * Consulta artículos para autocompletado
 * Ejecuta: DBA.sp_planeador_consultar_articulos
 */
router.post('/articulos', gestionPedidosController.consultarArticulos);

/**
 * POST /api/gestion-pedidos/generar-orden
 * Genera órdenes de compra/producción
 * Ejecuta: DBA.sp_web_grabar_documento
 */
router.post('/generar-orden', gestionPedidosController.generarDocumentos);

export default router;
