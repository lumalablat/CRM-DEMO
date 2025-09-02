import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { 
  getClients, 
  getClient, 
  createClient, 
  updateClient, 
  deleteClient 
} from '../controllers/clients.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getClients);
router.get('/:id', getClient);
router.post('/', createClient);
router.put('/:id', updateClient);
router.delete('/:id', deleteClient);

export default router;
