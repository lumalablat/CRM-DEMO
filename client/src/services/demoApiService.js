// Servicio que combina APIs reales con datos mock según el modo demo

import { 
  mockClientService, 
  mockQuotesService, 
  mockOrdersService, 
  mockReceiptsService,
  isDemoMode 
} from './mockService.js';

import { clientService } from './api.js';
import { quotesStoreService } from './quotesStoreService.js';
import { ordersStoreService } from './ordersStoreService.js';
import { cashReceiptsStoreService } from './cashReceiptsStoreService.js';

// Servicio combinado de clientes
export const demoClientService = {
  async getClients(params = {}) {
    if (isDemoMode()) {
      return await mockClientService.getClients(params);
    }
    return await clientService.getClients(params);
  },

  async getClient(id) {
    if (isDemoMode()) {
      return await mockClientService.getClient(id);
    }
    return await clientService.getClient(id);
  },

  async createClient(data) {
    if (isDemoMode()) {
      return await mockClientService.createClient(data);
    }
    return await clientService.createClient(data);
  },

  async updateClient(id, data) {
    if (isDemoMode()) {
      return await mockClientService.updateClient(id, data);
    }
    return await clientService.updateClient(id, data);
  },

  async getClientsStats() {
    if (isDemoMode()) {
      return await mockClientService.getClientsStats();
    }
    return await clientService.getClientsStats();
  },

  async getCities() {
    if (isDemoMode()) {
      return await mockClientService.getCities();
    }
    return await clientService.getCities();
  },

  async exportClients(params = {}) {
    if (isDemoMode()) {
      // En modo demo, simular exportación exitosa
      return Promise.resolve({
        data: new Blob(['Demo data'], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      });
    }
    return await clientService.exportClients(params);
  },

  async sendClientToSAG(id) {
    if (isDemoMode()) {
      // En modo demo, simular envío exitoso
      return Promise.resolve({
        data: { success: true, message: 'Cliente enviado a SAG (modo demo)' }
      });
    }
    return await clientService.sendClientToSAG(id);
  },

  async canDeleteClient(id) {
    if (isDemoMode()) {
      // En modo demo, simular que se puede eliminar
      return Promise.resolve({
        data: { success: true, canDelete: true }
      });
    }
    return await clientService.canDeleteClient(id);
  },

  async deleteClient(id) {
    if (isDemoMode()) {
      // Remover cliente de los datos mock
      const clients = JSON.parse(localStorage.getItem('crm_demo_clients') || '[]');
      const filteredClients = clients.filter(c => c.id !== parseInt(id));
      localStorage.setItem('crm_demo_clients', JSON.stringify(filteredClients));
      
      return Promise.resolve({
        data: { success: true, message: 'Cliente eliminado (modo demo)' }
      });
    }
    return await clientService.deleteClient(id);
  }
};

// Servicio combinado de cotizaciones
export const demoQuotesService = {
  async getQuotes(params = {}) {
    if (isDemoMode()) {
      return await mockQuotesService.getQuotes(params);
    }
    return await quotesStoreService.getQuotes(params);
  },

  async getQuote(id) {
    if (isDemoMode()) {
      return await mockQuotesService.getQuote(id);
    }
    return await quotesStoreService.getQuote(id);
  },

  async createQuote(data) {
    if (isDemoMode()) {
      return await mockQuotesService.createQuote(data);
    }
    return await quotesStoreService.createQuote(data);
  },

  async updateQuote(id, data) {
    if (isDemoMode()) {
      return await mockQuotesService.updateQuote(id, data);
    }
    return await quotesStoreService.updateQuote(id, data);
  },

  async getStats() {
    if (isDemoMode()) {
      return await mockQuotesService.getStats();
    }
    return await quotesStoreService.getStats();
  },

  async getClients() {
    if (isDemoMode()) {
      return await mockQuotesService.getClients();
    }
    return await quotesStoreService.getClients();
  },

  async getTiposReferidos() {
    if (isDemoMode()) {
      return await mockQuotesService.getTiposReferidos();
    }
    return await quotesStoreService.getTiposReferidos();
  },

  async getReferidos() {
    if (isDemoMode()) {
      return await mockQuotesService.getReferidos();
    }
    return await quotesStoreService.getReferidos();
  },

  async getCentrosCosto() {
    if (isDemoMode()) {
      return await mockQuotesService.getCentrosCosto();
    }
    return await quotesStoreService.getCentrosCosto();
  },

  async getFormasPago() {
    if (isDemoMode()) {
      return await mockQuotesService.getFormasPago();
    }
    return await quotesStoreService.getFormasPago();
  },

  async getCiudades() {
    if (isDemoMode()) {
      return await mockQuotesService.getCiudades();
    }
    return await quotesStoreService.getCiudades();
  },

  async getTiposInmueble() {
    if (isDemoMode()) {
      return await mockQuotesService.getTiposInmueble();
    }
    return await quotesStoreService.getTiposInmueble();
  },

  async getFilterOptions() {
    if (isDemoMode()) {
      // Retornar opciones mock para filtros
      return {
        data: {
          estados: [
            { value: 'abierta', label: 'Abierta' },
            { value: 'enviada', label: 'Enviada' },
            { value: 'convertida', label: 'Convertida' },
            { value: 'vencida', label: 'Vencida' }
          ],
          unidadesNegocio: [
            { value: 'Tienda', label: 'Tienda' },
            { value: 'Proyecto', label: 'Proyecto' }
          ]
        }
      };
    }
    return await quotesStoreService.getFilterOptions();
  },

  async anularQuote(id, motivo) {
    if (isDemoMode()) {
      // Simular anulación en modo demo
      const quotes = JSON.parse(localStorage.getItem('crm_demo_quotes') || '[]');
      const index = quotes.findIndex(q => q.id === parseInt(id));
      if (index !== -1) {
        quotes[index].estado = 'anulada';
        quotes[index].motivo_anulacion = motivo;
        quotes[index].updated_at = new Date().toISOString();
        localStorage.setItem('crm_demo_quotes', JSON.stringify(quotes));
      }
      return { success: true, message: 'Cotización anulada (modo demo)' };
    }
    return await quotesStoreService.anularQuote(id, motivo);
  },

  async revertirAnulacion(id) {
    if (isDemoMode()) {
      // Simular reversión de anulación
      const quotes = JSON.parse(localStorage.getItem('crm_demo_quotes') || '[]');
      const index = quotes.findIndex(q => q.id === parseInt(id));
      if (index !== -1) {
        quotes[index].estado = 'abierta';
        quotes[index].motivo_anulacion = null;
        quotes[index].updated_at = new Date().toISOString();
        localStorage.setItem('crm_demo_quotes', JSON.stringify(quotes));
      }
      return { success: true, message: 'Anulación revertida (modo demo)' };
    }
    return await quotesStoreService.revertirAnulacion(id);
  },

  async convertToOrder(id) {
    if (isDemoMode()) {
      // Simular conversión a pedido
      const quotes = JSON.parse(localStorage.getItem('crm_demo_quotes') || '[]');
      const orders = JSON.parse(localStorage.getItem('crm_demo_orders') || '[]');
      const quote = quotes.find(q => q.id === parseInt(id));
      
      if (quote) {
        quote.estado = 'convertida';
        quote.updated_at = new Date().toISOString();
        localStorage.setItem('crm_demo_quotes', JSON.stringify(quotes));

        // Crear pedido basado en la cotización
        const newOrderId = orders.length > 0 ? Math.max(...orders.map(o => o.id), 0) + 1 : 1;
        const newOrder = {
          id: newOrderId,
          client_id: quote.client_id,
          client_name: quote.client_name,
          client_email: quote.client_email,
          consecutivo: `PED-2024-${String(newOrderId).padStart(3, '0')}`,
          fecha_pedido: new Date().toISOString().split('T')[0],
          fecha_entrega: quote.fecha_vencimiento,
          estado: 'pendiente',
          unidad_negocio: quote.unidad_negocio || 'Tienda',
          asesor_asignado: quote.asesor_asignado,
          total: quote.total,
          descuento: quote.descuento,
          subtotal: quote.subtotal,
          quote_id: quote.id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        
        orders.push(newOrder);
        localStorage.setItem('crm_demo_orders', JSON.stringify(orders));
      }
      
      return { success: true, message: 'Cotización convertida a pedido (modo demo)', orderId: newOrderId };
    }
    return await quotesStoreService.convertToOrder(id);
  },

  async getQuoteProducts(quoteId) {
    if (isDemoMode()) {
      // Retornar productos mock
      return {
        success: true,
        data: [
          {
            id: 1,
            quote_id: quoteId,
            product_name: 'Producto Demo 1',
            quantity: 2,
            unit_price: 500000,
            total_price: 1000000
          }
        ]
      };
    }
    return await quotesStoreService.getQuoteProducts(quoteId);
  },

  async exportQuotes(params = {}) {
    if (isDemoMode()) {
      // Simular exportación exitosa
      return Promise.resolve({
        data: new Blob(['Demo quotes data'], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      });
    }
    return await quotesStoreService.exportQuotes(params);
  },

  async downloadQuotePDF(quoteId) {
    if (isDemoMode()) {
      // Simular descarga de PDF
      return Promise.resolve({
        data: new Blob(['Demo PDF content'], { type: 'application/pdf' })
      });
    }
    return await quotesStoreService.downloadQuotePDF(quoteId);
  },

  async deleteQuote(id) {
    if (isDemoMode()) {
      // Remover cotización de los datos mock
      const quotes = JSON.parse(localStorage.getItem('crm_demo_quotes') || '[]');
      const filteredQuotes = quotes.filter(q => q.id !== parseInt(id));
      localStorage.setItem('crm_demo_quotes', JSON.stringify(filteredQuotes));
      
      return { success: true, message: 'Cotización eliminada (modo demo)' };
    }
    return await quotesStoreService.deleteQuote(id);
  }
};

// Servicio combinado de pedidos
export const demoOrdersService = {
  async getOrders(params = {}) {
    if (isDemoMode()) {
      return await mockOrdersService.getOrders(params);
    }
    return await ordersStoreService.getOrders(params);
  },

  async getOrder(id) {
    if (isDemoMode()) {
      return await mockOrdersService.getOrder(id);
    }
    return await ordersStoreService.getOrder(id);
  },

  async updateOrder(id, data) {
    if (isDemoMode()) {
      return await mockOrdersService.updateOrder(id, data);
    }
    return await ordersStoreService.updateOrder(id, data);
  },

  async getStats() {
    if (isDemoMode()) {
      return await mockOrdersService.getStats();
    }
    return await ordersStoreService.getStats();
  },

  async getFilterOptions() {
    if (isDemoMode()) {
      // Retornar opciones mock para filtros
      return {
        data: {
          estados: [
            { value: 'pendiente', label: 'Pendiente' },
            { value: 'en_progreso', label: 'En Progreso' },
            { value: 'entregado', label: 'Entregado' }
          ],
          unidadesNegocio: [
            { value: 'Tienda', label: 'Tienda' },
            { value: 'Proyecto', label: 'Proyecto' }
          ]
        }
      };
    }
    return await ordersStoreService.getFilterOptions();
  },

  async getOrderProducts(orderId) {
    if (isDemoMode()) {
      // Retornar productos mock
      return {
        success: true,
        data: [
          {
            id: 1,
            order_id: orderId,
            product_name: 'Producto Demo 1',
            quantity: 2,
            unit_price: 500000,
            total_price: 1000000
          }
        ]
      };
    }
    return await ordersStoreService.getOrderProducts(orderId);
  },

  async updateOrderStatus(id, statusData) {
    if (isDemoMode()) {
      // Actualizar estado en los datos mock
      const orders = JSON.parse(localStorage.getItem('crm_demo_orders') || '[]');
      const index = orders.findIndex(o => o.id === parseInt(id));
      if (index !== -1) {
        orders[index].estado = statusData.estado;
        orders[index].updated_at = new Date().toISOString();
        localStorage.setItem('crm_demo_orders', JSON.stringify(orders));
      }
      return { success: true, message: 'Estado actualizado (modo demo)' };
    }
    return await ordersStoreService.updateOrderStatus(id, statusData);
  },

  async exportOrders(params = {}) {
    if (isDemoMode()) {
      // Simular exportación exitosa
      return Promise.resolve({
        data: new Blob(['Demo orders data'], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      });
    }
    // Si no está en modo demo, intentar llamar al servicio original (puede no existir)
    try {
      return await ordersStoreService.exportOrders(params);
    } catch (error) {
      console.warn('Método exportOrders no implementado en el servicio original');
      throw error;
    }
  }
};

// Servicio combinado de recibos
export const demoReceiptsService = {
  async getReceipts(params = {}) {
    if (isDemoMode()) {
      return await mockReceiptsService.getReceipts(params);
    }
    return await cashReceiptsStoreService.getReceipts(params);
  },

  async createReceipt(data) {
    if (isDemoMode()) {
      return await mockReceiptsService.createReceipt(data);
    }
    return await cashReceiptsStoreService.createReceipt(data);
  },

  async getStats() {
    if (isDemoMode()) {
      return await mockReceiptsService.getStats();
    }
    return await cashReceiptsStoreService.getStats();
  },

  async getTiposTransaccion() {
    if (isDemoMode()) {
      return await mockReceiptsService.getTiposTransaccion();
    }
    return await cashReceiptsStoreService.getTiposTransaccion();
  },

  async getEntidadesOrigen() {
    if (isDemoMode()) {
      return await mockReceiptsService.getEntidadesOrigen();
    }
    return await cashReceiptsStoreService.getEntidadesOrigen();
  },

  async getFilterOptions() {
    if (isDemoMode()) {
      // Retornar opciones mock para filtros
      return {
        data: {
          tiposTransaccion: [
            { value: 'Anticipo', label: 'Anticipo' },
            { value: 'Pago Parcial', label: 'Pago Parcial' },
            { value: 'Pago Total', label: 'Pago Total' },
            { value: 'Pago Saldo', label: 'Pago Saldo' }
          ],
          entidadesOrigen: [
            { value: 'Bancolombia', label: 'Bancolombia' },
            { value: 'BBVA', label: 'BBVA' },
            { value: 'Davivienda', label: 'Davivienda' },
            { value: 'Efectivo', label: 'Efectivo' }
          ]
        }
      };
    }
    return await cashReceiptsStoreService.getFilterOptions();
  },

  async getReceipt(id) {
    if (isDemoMode()) {
      // Buscar recibo en los datos mock
      const receipts = JSON.parse(localStorage.getItem('crm_demo_receipts') || '[]');
      const receipt = receipts.find(r => r.id === parseInt(id));
      
      if (!receipt) {
        throw new Error('Recibo no encontrado');
      }
      
      return { data: receipt };
    }
    return await cashReceiptsStoreService.getReceipt(id);
  },

  async exportReceipts(params = {}) {
    if (isDemoMode()) {
      // Simular exportación exitosa
      return Promise.resolve({
        data: new Blob(['Demo receipts data'], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      });
    }
    return await cashReceiptsStoreService.exportReceipts(params);
  }
};
