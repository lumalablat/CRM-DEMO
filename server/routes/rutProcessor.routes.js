import express from 'express';
import { uploadRUT, testRUT, uploadMiddleware } from '../controllers/rutProcessor.controller.js';

const router = express.Router();

// Endpoint para subir y procesar RUT
router.post('/upload-rut', uploadMiddleware, uploadRUT);

// Endpoint temporal para testing y debugging
router.post('/test-rut', uploadMiddleware, testRUT);

export default router;
