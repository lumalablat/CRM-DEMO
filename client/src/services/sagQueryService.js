import { api } from './api.js';

export const sagQueryService = {
  // Obtener espacios disponibles
  async getEspacios() {
    try {
      const response = await api.get('/sag-query/espacios');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo espacios:', error);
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
      console.error('Error obteniendo descripción del artículo:', error);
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
      console.error('Error obteniendo componentes del artículo:', error);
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
      console.error('Error calculando precio del producto:', error);
      // Devolver precio 0 en lugar de lanzar error
      return { success: true, data: { precio: 0 } };
    }
  }
};

