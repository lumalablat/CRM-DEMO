import express from 'express';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate);

// TODO: Add controller functions
router.get('/', (req, res) => res.json({ message: 'receiptsProject endpoint' }));

export default router;
