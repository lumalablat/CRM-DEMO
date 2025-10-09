import api from './api.js';

export const ordersStoreService = {
  // Obtener pedidos con filtros y paginación
  async getOrders(params = {}) {
    try {
      const response = await api.get('/orders-store', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo pedidos:', error);
      throw error;
    }
  },

  // Obtener estadísticas de pedidos
  async getStats(params = {}) {
    try {
      const response = await api.get('/orders-store/stats', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo estadísticas de pedidos:', error);
      throw error;
    }
  },

  // Obtener un pedido específico
  async getOrder(id) {
    try {
      const response = await api.get(`/orders-store/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo pedido:', error);
      throw error;
    }
  },

  // Obtener productos de un pedido
  async getOrderProducts(orderId) {
    try {
      const response = await api.get(`/orders-store/${orderId}/products`);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo productos del pedido:', error);
      throw error;
    }
  },

  // Actualizar estado del pedido
  async updateOrderStatus(id, statusData) {
    try {
      const response = await api.put(`/orders-store/${id}/status`, statusData);
      return response.data;
    } catch (error) {
      console.error('Error actualizando estado del pedido:', error);
      throw error;
    }
  },

  // Obtener opciones para filtros
  async getFilterOptions() {
    try {
      const response = await api.get('/orders-store/filter-options');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo opciones de filtros:', error);
      throw error;
    }
  },

  // Actualizar un pedido completo
  async updateOrder(id, orderData) {
    try {
      const response = await api.put(`/orders-store/${id}`, orderData);
      return response.data;
    } catch (error) {
      console.error('Error actualizando pedido:', error);
      throw error;
    }
  },

  // Exportar pedidos a Excel
  async exportOrders(params = {}) {
    try {
      const response = await api.get('/orders-store/export', {
        params,
        responseType: 'blob'
      });
      return response;
    } catch (error) {
      console.error('Error exportando pedidos:', error);
      throw error;
    }
  }
};
