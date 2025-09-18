import api from './api.js';

export const quotesStoreService = {
  // Obtener cotizaciones con filtros y paginación
  async getQuotes(params = {}) {
    try {
      const response = await api.get('/quotes-store', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo cotizaciones:', error);
      throw error;
    }
  },

  // Obtener estadísticas de cotizaciones
  async getStats(search = '', additionalParams = {}) {
    try {
      const params = {
        ...(search ? { search } : {}),
        ...additionalParams
      };
      const response = await api.get('/quotes-store/stats', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo estadísticas:', error);
      throw error;
    }
  },

  // Obtener opciones para filtros
  async getFilterOptions() {
    try {
      const response = await api.get('/quotes-store/filter-options');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo opciones de filtros:', error);
      throw error;
    }
  },

  // Anular cotización
  async anularQuote(id, motivo) {
    try {
      const response = await api.put(`/quotes-store/${id}/anular`, { motivo });
      return response.data;
    } catch (error) {
      console.error('Error anulando cotización:', error);
      throw error;
    }
  },

  // Obtener una cotización específica
  async getQuote(id) {
    try {
      const response = await api.get(`/quotes-store/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo cotización:', error);
      throw error;
    }
  },

  // Crear nueva cotización
  async createQuote(quoteData) {
    try {
      const response = await api.post('/quotes-store', quoteData);
      return response.data;
    } catch (error) {
      console.error('Error creando cotización:', error);
      throw error;
    }
  },

  // Actualizar cotización
  async updateQuote(id, quoteData) {
    try {
      const response = await api.put(`/quotes-store/${id}`, quoteData);
      return response.data;
    } catch (error) {
      console.error('Error actualizando cotización:', error);
      throw error;
    }
  },

  // Eliminar cotización
  async deleteQuote(id) {
    try {
      const response = await api.delete(`/quotes-store/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error eliminando cotización:', error);
      throw error;
    }
  },

  // Exportar cotizaciones a Excel
  async exportQuotes(params = {}) {
    try {
      const response = await api.get('/quotes-store/export/excel', { 
        params,
        responseType: 'blob' // Para manejar archivos binarios
      });
      return response;
    } catch (error) {
      console.error('Error exportando cotizaciones:', error);
      throw error;
    }
  },

  // Métodos para obtener opciones de formulario
  async getClients() {
    try {
      const response = await api.get('/clients', { 
        params: { 
          estado: '1', // Solo clientes activos
          limit: 5000,  // Traer muchos más registros para el dropdown
          page: 1       // Asegurar que empezamos desde la primera página
        } 
      });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo clientes:', error);
      throw error;
    }
  },

  async getTiposReferidos() {
    try {
      const response = await api.get('/quotes-store/tipos-referidos');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo tipos de referidos:', error);
      throw error;
    }
  },

  async getReferidos() {
    try {
      const response = await api.get('/quotes-store/referidos');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo referidos:', error);
      throw error;
    }
  },

  async getCentrosCosto() {
    try {
      const response = await api.get('/clients/cost-centers');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo centros de costo:', error);
      throw error;
    }
  },

  async getFormasPago() {
    try {
      const response = await api.get('/quotes-store/formas-pago');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo formas de pago:', error);
      throw error;
    }
  },

  async getCiudades() {
    try {
      const response = await api.get('/clients/cities/list');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo ciudades:', error);
      throw error;
    }
  },

  async getTiposInmueble() {
    try {
      const response = await api.get('/quotes-store/tipos-inmueble');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo tipos de inmueble:', error);
      throw error;
    }
  }
};
