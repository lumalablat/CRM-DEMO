import api from './api';

export const cashReceiptsStoreService = {
  async getReceipts(params = {}) {
    try {
      const response = await api.get('/receipts-store', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo recibos:', error);
      throw error;
    }
  },

  async createReceipt(receiptData) {
    try {
      const response = await api.post('/receipts-store', receiptData);
      return response.data;
    } catch (error) {
      console.error('Error creando recibo:', error);
      throw error;
    }
  },

  async getStats(params = {}) {
    try {
      const response = await api.get('/receipts-store/stats', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo estadísticas de recibos:', error);
      throw error;
    }
  },

  async getFilterOptions() {
    try {
      const response = await api.get('/receipts-store/filter-options');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo opciones de filtros:', error);
      throw error;
    }
  },

  async getReceipt(id) {
    try {
      const response = await api.get(`/receipts-store/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo recibo:', error);
      throw error;
    }
  },

  async getTiposTransaccion() {
    try {
      const response = await api.get('/receipts-store/tipos-transaccion');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo tipos de transacción:', error);
      throw error;
    }
  },

  async getEntidadesOrigen() {
    try {
      const response = await api.get('/receipts-store/entidades-origen');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo entidades origen:', error);
      throw error;
    }
  },

  async exportReceipts(params = {}) {
    try {
      const response = await api.get('/receipts-store/export', {
        params,
        responseType: 'blob'
      });
      return response;
    } catch (error) {
      console.error('Error exportando recibos:', error);
      throw error;
    }
  }
};

