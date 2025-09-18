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
  }
};
