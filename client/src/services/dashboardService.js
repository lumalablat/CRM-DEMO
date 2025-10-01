import api from './api';

export const dashboardService = {
  async getTimelineData(params = {}) {
    try {
      const response = await api.get('/dashboard/timeline', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo datos de timeline:', error);
      throw error;
    }
  },

  async getQuotesDistribution(params = {}) {
    try {
      const response = await api.get('/dashboard/quotes-distribution', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo distribución de cotizaciones:', error);
      throw error;
    }
  },

  async getOrdersDistribution(params = {}) {
    try {
      const response = await api.get('/dashboard/orders-distribution', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo distribución de pedidos:', error);
      throw error;
    }
  },

  async getUENDistribution(params = {}) {
    try {
      const response = await api.get('/dashboard/uen-distribution', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo distribución por UEN:', error);
      throw error;
    }
  }
};

