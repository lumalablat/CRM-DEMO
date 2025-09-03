import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { 
  getClients, 
  getClient, 
  createClient, 
  updateClient, 
  deleteClient,
  getCities,
  exportClients
} from '../controllers/clients.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getClients);
router.get('/cities/list', getCities);
router.get('/export/excel', exportClients);
router.get('/:id', getClient);
router.post('/', createClient);
router.put('/:id', updateClient);
router.delete('/:id', deleteClient);

export default router;
