import { api } from './api.js';
import { toast } from 'react-hot-toast';

// Variable para rastrear si ya se mostró el error de SAG (evitar spam)
let sagErrorShown = false;
let sagErrorTimeout = null;

// Función para resetear el flag después de 30 segundos
const resetSagErrorFlag = () => {
  if (sagErrorTimeout) {
    clearTimeout(sagErrorTimeout);
  }
  sagErrorTimeout = setTimeout(() => {
    sagErrorShown = false;
  }, 30000); // 30 segundos
};

// Función para detectar errores de SAG y mostrar notificación
const handleSagError = (error, action = '') => {
  const errorMessage = error.response?.data?.error || error.message || '';
  const isSagError = errorMessage.includes('SAG') || 
                     errorMessage.includes('GRUPOFOKUSS-INVENTARIO') ||
                     errorMessage.includes('Cannot open database');
  
  // Solo mostrar el toast una vez cada 30 segundos para no ser invasivo
  if (isSagError && !sagErrorShown) {
    sagErrorShown = true;
    toast.error(
      `⚠️ Servicio SAG temporalmente no disponible. ${action ? `No se pudieron cargar ${action}.` : 'Por favor, intenta más tarde.'}`,
      {
        duration: 6000,
        position: 'top-right',
        style: {
          background: '#FEF3C7',
          color: '#92400E',
          border: '1px solid #FCD34D',
        },
        icon: '⚠️',
      }
    );
    resetSagErrorFlag();
  }
  
  console.error('Error SAG:', errorMessage);
};

export const sagQueryService = {
  // Obtener espacios disponibles
  async getEspacios() {
    try {
      const response = await api.get('/sag-query/espacios');
      return response.data;
    } catch (error) {
      handleSagError(error, 'espacios disponibles');
      // Devolver array vacío en lugar de lanzar error
      return { success: true, data: [] };
    }
  },

  // Obtener códigos de artículos con búsqueda opcional
  async getArticulosCodigos(search = '') {
    try {
      console.log('🔍 Frontend - Solicitando códigos de artículos con búsqueda:', search);
      const params = search ? { search } : {};
      const response = await api.get('/sag-query/articulos/codigos', { params });
      console.log('✅ Frontend - Códigos recibidos:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Frontend - Error obteniendo códigos de artículos:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        code: error.code
      });
      handleSagError(error, 'códigos de artículos');
      // Devolver array vacío en lugar de lanzar error para que no se quede cargando
      return { success: true, data: [] };
    }
  },

  // Obtener artículos por descripción con búsqueda opcional
  async getArticulosPorDescripcion(search = '') {
    try {
      console.log('🔍 Frontend - Solicitando artículos por descripción con búsqueda:', search);
      const params = search ? { search } : {};
      const response = await api.get('/sag-query/articulos/descripcion', { params });
      console.log('✅ Frontend - Artículos por descripción recibidos:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Frontend - Error obteniendo artículos por descripción:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        code: error.code
      });
      handleSagError(error, 'artículos por descripción');
      // Devolver array vacío en lugar de lanzar error para que no se quede cargando
      return { success: true, data: [] };
    }
  },

  // Obtener descripción de un artículo específico
  async getArticuloDescripcion(codigo) {
    try {
      const response = await api.get(`/sag-query/articulos/descripcion/${codigo}`);
      return response.data;
    } catch (error) {
      handleSagError(error, 'descripción del artículo');
      // Devolver array vacío en lugar de lanzar error
      return { success: true, data: [] };
    }
  },

  // Obtener componentes de un artículo específico
  async getArticuloComponentes(codigo) {
    try {
      const response = await api.get(`/sag-query/articulos/componentes/${codigo}`);
      return response.data;
    } catch (error) {
      handleSagError(error, 'componentes del artículo');
      // Devolver array vacío en lugar de lanzar error
      return { success: true, data: [] };
    }
  },

  // Calcular precio total de un producto
  async calcularPrecioProducto(codigo) {
    try {
      const response = await api.get(`/sag-query/articulos/precio/${codigo}`);
      return response.data;
    } catch (error) {
      handleSagError(error, 'precio del producto');
      // Devolver precio 0 en lugar de lanzar error
      return { success: true, data: { precio: 0 } };
    }
  }
};

