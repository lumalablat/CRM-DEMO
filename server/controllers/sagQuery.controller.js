import SagQueryService from '../services/sagQueryService.js';

// Obtener espacios disponibles
export async function getEspacios(req, res) {
  try {
    console.log('🔍 Controlador: Obteniendo espacios disponibles');
    
    const espacios = await SagQueryService.getEspacios();
    
    res.json({
      success: true,
      data: espacios,
      message: 'Espacios obtenidos exitosamente'
    });
  } catch (error) {
    console.error('Error obteniendo espacios:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo espacios: ' + error.message,
      error: error.message
    });
  }
}

// Obtener códigos de artículos con búsqueda opcional
export async function getArticulosCodigos(req, res) {
  try {
    const { search } = req.query;
    console.log(`🔍 Controlador: Obteniendo códigos de artículos, búsqueda: "${search}"`);
    
    const codigos = await SagQueryService.getArticulosCodigos(search);
    
    res.json({
      success: true,
      data: codigos,
      message: 'Códigos de artículos obtenidos exitosamente'
    });
  } catch (error) {
    console.error('Error obteniendo códigos de artículos:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo códigos de artículos: ' + error.message,
      error: error.message
    });
  }
}

// Obtener artículos por descripción con búsqueda opcional
export async function getArticulosPorDescripcion(req, res) {
  try {
    const { search } = req.query;
    console.log(`🔍 Controlador: Obteniendo artículos por descripción, búsqueda: "${search}"`);
    
    const articulos = await SagQueryService.getArticulosPorDescripcion(search);
    
    res.json({
      success: true,
      data: articulos,
      message: 'Artículos obtenidos por descripción exitosamente'
    });
  } catch (error) {
    console.error('Error obteniendo artículos por descripción:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo artículos por descripción: ' + error.message,
      error: error.message
    });
  }
}

// Obtener descripción de un artículo específico
export async function getArticuloDescripcion(req, res) {
  try {
    const { codigo } = req.params;
    console.log(`🔍 Controlador: Obteniendo descripción para código: "${codigo}"`);
    
    const descripcion = await SagQueryService.getArticuloDescripcion(codigo);
    
    res.json({
      success: true,
      data: { descripcion },
      message: 'Descripción obtenida exitosamente'
    });
  } catch (error) {
    console.error('Error obteniendo descripción del artículo:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo descripción del artículo: ' + error.message,
      error: error.message
    });
  }
}

// Obtener componentes de un artículo específico
export async function getArticuloComponentes(req, res) {
  try {
    const { codigo } = req.params;
    console.log(`🔍 Controlador: Obteniendo componentes para código: "${codigo}"`);
    
    const componentes = await SagQueryService.getArticuloComponentes(codigo);
    
    res.json({
      success: true,
      data: componentes,
      message: 'Componentes obtenidos exitosamente'
    });
  } catch (error) {
    console.error('Error obteniendo componentes del artículo:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo componentes del artículo: ' + error.message,
      error: error.message
    });
  }
}

// Calcular precio total de un producto
export async function calcularPrecioProducto(req, res) {
  try {
    const { codigo } = req.params;
    console.log(`🔍 Controlador: Calculando precio para código: "${codigo}"`);
    
    const precio = await SagQueryService.calcularPrecioProducto(codigo);
    
    res.json({
      success: true,
      data: { precio },
      message: 'Precio calculado exitosamente'
    });
  } catch (error) {
    console.error('Error calculando precio del producto:', error);
    res.status(500).json({
      success: false,
      message: 'Error calculando precio del producto: ' + error.message,
      error: error.message
    });
  }
}

export const sagQueryController = {
  getEspacios,
  getArticulosCodigos,
  getArticulosPorDescripcion,
  getArticuloDescripcion,
  getArticuloComponentes,
  calcularPrecioProducto
};

