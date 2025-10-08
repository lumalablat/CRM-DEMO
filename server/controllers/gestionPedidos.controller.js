import * as gestionPedidosService from '../services/gestionPedidosService.js';

/**
 * POST /api/gestion-pedidos/datos
 * Consulta datos de gestión de demanda
 */
export const consultarGestionDemanda = async (req, res) => {
  console.log('📥 [GESTION][CONTROLLER] /datos - Body recibido:', req.body);
  
  try {
    const {
      tiempoRotacion,
      categoria,
      linea,
      top,
      tiempoSugerido,
      articuloSeleccionado,
      alertas
    } = req.body;

    // Validar parámetros obligatorios
    if (!tiempoRotacion || !categoria || !linea || !top || !tiempoSugerido) {
      console.log('❌ [GESTION][CONTROLLER] Parámetros faltantes');
      return res.status(400).json({
        success: false,
        message: 'Faltan parámetros obligatorios: tiempoRotacion, categoria, linea, top, tiempoSugerido'
      });
    }

    console.log('✅ [GESTION][CONTROLLER] Parámetros validados, llamando servicio...');

    // Convertir 'todos' a 10000 para el SP (10000 = sin límite)
    let topValue;
    if (typeof top === 'string' && top.toLowerCase() === 'todos') {
      topValue = 10000;
    } else {
      topValue = parseInt(top);
    }

    // Llamar al servicio
    const datos = await gestionPedidosService.consultarGestionDemanda({
      tiempoRotacion,
      categoria,
      linea,
      top: topValue,
      tiempoSugerido: parseInt(tiempoSugerido),
      articuloSeleccionado: articuloSeleccionado || '',
      alertas: parseInt(alertas) || 0
    });

    console.log('✅ [GESTION][CONTROLLER] Datos obtenidos:', datos.length, 'registros');

    res.json({
      success: true,
      data: datos
    });

  } catch (error) {
    console.error('❌ [GESTION][CONTROLLER] Error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * POST /api/gestion-pedidos/articulos
 * Consulta artículos para autocompletado
 */
export const consultarArticulos = async (req, res) => {
  console.log('📥 [GESTION][CONTROLLER] /articulos - Body recibido:', req.body);
  
  try {
    const { query } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'El parámetro query es obligatorio'
      });
    }

    const articulos = await gestionPedidosService.consultarArticulos(query);

    res.json({
      success: true,
      data: articulos
    });

  } catch (error) {
    console.error('❌ [GESTION][CONTROLLER] Error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * POST /api/gestion-pedidos/generar-orden
 * Genera órdenes de compra/producción
 */
export const generarDocumentos = async (req, res) => {
  console.log('📥 [GESTION][CONTROLLER] /generar-orden - Body recibido:', req.body);
  
  try {
    const { documentos } = req.body;

    if (!documentos || !Array.isArray(documentos) || documentos.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Se requiere un array de documentos con al menos un elemento'
      });
    }

    console.log('📄 [GESTION][CONTROLLER] Generando', documentos.length, 'documento(s)...');

    const resultado = await gestionPedidosService.generarDocumentos(documentos);

    res.json(resultado);

  } catch (error) {
    console.error('❌ [GESTION][CONTROLLER] Error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export default {
  consultarGestionDemanda,
  consultarArticulos,
  generarDocumentos
};

