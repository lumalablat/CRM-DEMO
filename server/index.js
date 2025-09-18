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
app.use(cors());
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

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', apiRoutes);

// Catch all handler: send back React's index.html file for any non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  
  // Iniciar programador de limpieza automática
  cleanupScheduler.start();
});
