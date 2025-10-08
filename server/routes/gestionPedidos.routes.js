import { Router } from 'express';

const router = Router();

// POST /api/gestion-pedidos/datos
router.post('/datos', async (req, res) => {
  try {
    const { tiempoRotacion, categoria, linea, top, tiempoSugerido, articuloSeleccionado, alertas } = req.body || {};
    if (!tiempoRotacion || !categoria || !linea || top === undefined || !tiempoSugerido) {
      return res.status(400).json({ success: false, message: 'Parámetros incompletos' });
    }
    const nTop = Number(top === 'todos' ? 10000 : top);
    if (Number.isNaN(nTop) || nTop < 10 || nTop > 10000) {
      return res.status(400).json({ success: false, message: 'Top inválido' });
    }
    const nAlertas = Number(alertas || 0);
    if (![0, 1].includes(nAlertas)) {
      return res.status(400).json({ success: false, message: 'Parámetro alertas inválido' });
    }

    // Placeholder: devolver estructura vacía hasta implementar SP
    return res.json({ success: true, data: [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Error interno' });
  }
});

// POST /api/gestion-pedidos/articulos
router.post('/articulos', async (req, res) => {
  try {
    const { categoria, linea, top } = req.body || {};
    if (!categoria || !linea || top === undefined) {
      return res.status(400).json({ success: false, message: 'Parámetros incompletos' });
    }
    return res.json({ success: true, data: [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Error interno' });
  }
});

// POST /api/gestion-pedidos/generar-orden
router.post('/generar-orden', async (req, res) => {
  try {
    const { documentos } = req.body || {};
    if (!Array.isArray(documentos) || documentos.length === 0) {
      return res.status(400).json({ success: false, message: 'No hay documentos' });
    }
    // Placeholder: tratar como éxito
    return res.json({ success: true, documentosCreados: documentos.length, message: 'Documentos generados' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Error interno' });
  }
});

export default router;


