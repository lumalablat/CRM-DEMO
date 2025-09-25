import { api } from './api.js';

export const sagQueryService = {
  // Obtener espacios disponibles
  async getEspacios() {
    try {
      const response = await api.get('/sag-query/espacios');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo espacios:', error);
      throw error;
    }
  },

  // Obtener códigos de artículos con búsqueda opcional
  async getArticulosCodigos(search = '') {
    try {
      const params = search ? { search } : {};
      const response = await api.get('/sag-query/articulos/codigos', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo códigos de artículos:', error);
      throw error;
    }
  },

  // Obtener descripción de un artículo específico
  async getArticuloDescripcion(codigo) {
    try {
      const response = await api.get(`/sag-query/articulos/descripcion/${codigo}`);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo descripción del artículo:', error);
      throw error;
    }
  },

  // Obtener componentes de un artículo específico
  async getArticuloComponentes(codigo) {
    try {
      const response = await api.get(`/sag-query/articulos/componentes/${codigo}`);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo componentes del artículo:', error);
      throw error;
    }
  },

  // Calcular precio total de un producto
  async calcularPrecioProducto(codigo) {
    try {
      const response = await api.get(`/sag-query/articulos/precio/${codigo}`);
      return response.data;
    } catch (error) {
      console.error('Error calculando precio del producto:', error);
      throw error;
    }
  }
};

