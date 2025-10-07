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
  async getStats(params = {}) {
    try {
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

  // Revertir anulación de cotización
  async revertirAnulacion(id) {
    try {
      const response = await api.put(`/quotes-store/${id}/revertir-anulacion`);
      return response.data;
    } catch (error) {
      console.error('Error revirtiendo anulación:', error);
      throw error;
    }
  },

  // Convertir cotización a pedido
  async convertToOrder(id) {
    try {
      const response = await api.post(`/quotes-store/${id}/convert-to-order`);
      return response.data;
    } catch (error) {
      console.error('Error convirtiendo cotización a pedido:', error);
      throw error;
    }
  },

  // Obtener una cotización específica
  async getQuote(id) {
    try {
      console.log('🔍 Debug - Llamando API con ID:', id);
      const response = await api.get(`/quotes-store/${id}`);
      console.log('🔍 Debug - Respuesta completa de axios:', response);
      console.log('🔍 Debug - response.data:', response.data);
      console.log('🔍 Debug - Tipo de response.data:', typeof response.data);
      
      // Verificar si response.data es una string que necesita ser parseada
      if (typeof response.data === 'string') {
        // Verificar si es HTML (error del servidor)
        if (response.data.trim().startsWith('<!doctype') || response.data.trim().startsWith('<html')) {
          console.error('❌ El servidor devolvió HTML en lugar de JSON:', response.data.substring(0, 200));
          throw new Error('El servidor devolvió una página de error. Verifique que el endpoint esté funcionando correctamente.');
        }
        
        console.log('🔍 Debug - Parseando string JSON...');
        try {
          return JSON.parse(response.data);
        } catch (parseError) {
          console.error('❌ Error parseando JSON:', parseError);
          console.error('❌ Contenido recibido:', response.data.substring(0, 500));
          throw new Error('Error parseando la respuesta del servidor');
        }
      }
      
      return response.data;
    } catch (error) {
      console.error('Error obteniendo cotización:', error);
      
      // Si es un error de red o del servidor, proporcionar un mensaje más claro
      if (error.response?.status === 401) {
        throw new Error('Sesión expirada. Por favor, inicie sesión nuevamente.');
      } else if (error.response?.status === 404) {
        throw new Error('Cotización no encontrada.');
      } else if (error.response?.status >= 500) {
        throw new Error('Error del servidor. Por favor, intente nuevamente.');
      } else if (error.message.includes('Network Error')) {
        throw new Error('Error de conexión. Verifique que el servidor esté funcionando.');
      }
      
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

  // Obtener productos de una cotización
  async getQuoteProducts(quoteId) {
    try {
      console.log('[FRONT][PRODUCTOS] solicitando productos para cotización:', quoteId);
      const url = `/quotes-store/${quoteId}/products`;
      const response = await api.get(url);
      console.log('[FRONT][PRODUCTOS] respuesta axios status:', response.status);
      console.log('[FRONT][PRODUCTOS] data recibida tipo:', typeof response.data);
      console.log('[FRONT][PRODUCTOS] payload:', response.data);
      return response.data;
    } catch (error) {
      console.error('[FRONT][PRODUCTOS] Error obteniendo productos de cotización:', error);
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
  },

  // Descargar PDF de cotización
  async downloadQuotePDF(quoteId) {
    try {
      const response = await api.get(`/quotes-store/${quoteId}/pdf`, {
        responseType: 'blob'
      });
      return response;
    } catch (error) {
      console.error('Error descargando PDF de cotización:', error);
      throw error;
    }
  }
};
