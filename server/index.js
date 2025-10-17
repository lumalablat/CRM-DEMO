import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { errorHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';
import cleanupScheduler from './scheduler/cleanupScheduler.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Configuración de CORS para desarrollo y producción
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://192.168.1.8:5173', // IP de red para acceso móvil
  'http://192.168.1.8:3000', // IP de red para API móvil
  process.env.FRONTEND_URL,
].filter(Boolean); // Elimina valores undefined

app.use(cors({
  origin: function (origin, callback) {
    // Permitir requests sin origin (como mobile apps o curl)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.log('⚠️ CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '5mb' }));

// Middleware para parsear arrays en query parameters
app.use((req, res, next) => {
  // Convertir parámetros como centroCosto[]=1&centroCosto[]=2 a arrays
  Object.keys(req.query).forEach(key => {
    if (key.endsWith('[]')) {
      const arrayKey = key.slice(0, -2);
      if (!req.query[arrayKey]) {
        req.query[arrayKey] = [];
      }
      if (Array.isArray(req.query[key])) {
        req.query[arrayKey] = req.query[key];
      } else {
        req.query[arrayKey] = [req.query[key]];
      }
      delete req.query[key];
    }
  });
  next();
});

app.use(morgan('dev'));

// Serve static files from the React build
app.use(express.static(path.join(__dirname, '../client/dist')));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', apiRoutes);

// Catch all handler: send back React's index.html file for any non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🌐 Network access: http://192.168.1.8:${PORT}`);
  
  // Iniciar programador de limpieza automática
  cleanupScheduler.start();
});
