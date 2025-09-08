import api from './api';

export const sagIntegrationService = {
  // Integrar nuevo cliente con SAG
  async integrateNewClient(clientId) {
    try {
      const response = await api.post(`/sag/integrate-client/${clientId}`);
      return response.data;
    } catch (error) {
      console.error('Error integrando cliente con SAG:', error);
      throw error;
    }
  },

  // Obtener logs de integración (solo admins)
  async getLogs(params = {}) {
    try {
      const response = await api.get('/sag/logs', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo logs SAG:', error);
      throw error;
    }
  },

  // Obtener detalle de un log específico
  async getLogDetail(logId) {
    try {
      const response = await api.get(`/sag/logs/${logId}`);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo detalle del log:', error);
      throw error;
    }
  },

  // Reintentar integración fallida
  async retryIntegration(logId) {
    try {
      const response = await api.post(`/sag/logs/${logId}/retry`);
      return response.data;
    } catch (error) {
      console.error('Error reintentando integración:', error);
      throw error;
    }
  },

  // Obtener estadísticas de integración
  async getStats(days = 30) {
    try {
      const response = await api.get('/sag/stats', { params: { days } });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo estadísticas SAG:', error);
      throw error;
    }
  }
};
