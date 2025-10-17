import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { 
  getClients, 
  getClient, 
  createClient, 
  updateClient, 
  deleteClient,
  canDeleteClient,
  getCities,
  exportClients,
  getCountries,
  getDepartments,
  getCitiesByDepartment,
  getCityLocationInfo,
  getDocumentsTypes,
  getOrigins,
  getTiposRetencion,
  getTiposRespFiscal,
  getCostCenters,
  getActividadesComerciales,
  getClientsStats,
  sendClientToSAG
} from '../controllers/clients.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getClients);
router.get('/stats', getClientsStats);
router.get('/cities/list', getCities);
router.get('/export/excel', exportClients);

// Nuevas rutas para formulario de edición
router.get('/countries', getCountries);
router.get('/departments/:countryCode', getDepartments);
router.get('/cities/department/:departmentCode', getCitiesByDepartment);
router.get('/cities/location/:daneCode', getCityLocationInfo);
router.get('/documents-types', getDocumentsTypes);
router.get('/origins', getOrigins);
router.get('/tipos-retencion', getTiposRetencion);
router.get('/tipos-resp-fiscal', getTiposRespFiscal);
router.get('/cost-centers', getCostCenters);
router.get('/actividades-comerciales', getActividadesComerciales);

router.get('/:id', getClient);
router.get('/:id/can-delete', canDeleteClient);
router.post('/', createClient);
router.put('/:id', updateClient);
router.delete('/:id', deleteClient);
router.post('/:id/send-to-sag', sendClientToSAG);

export default router;
