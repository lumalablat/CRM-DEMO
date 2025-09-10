import api from './api.js';

export const cleanupService = {
  // Ejecutar limpieza manual
  async performCleanup() {
    try {
      const response = await api.post('/cleanup/perform');
      return response.data;
    } catch (error) {
      console.error('Error ejecutando limpieza:', error);
      throw error;
    }
  },

  // Obtener estadísticas de limpieza
  async getStats() {
    try {
      const response = await api.get('/cleanup/stats');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo estadísticas de limpieza:', error);
      throw error;
    }
  },

  // Obtener logs de limpieza
  async getLogs(days = 7) {
    try {
      const response = await api.get('/cleanup/logs', {
        params: { days }
      });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo logs de limpieza:', error);
      throw error;
    }
  }
};
