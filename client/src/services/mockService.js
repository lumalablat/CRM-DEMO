// Servicio mock para simular operaciones de base de datos usando localStorage

import { 
  mockClients, 
  mockQuotes, 
  mockOrders, 
  mockReceipts, 
  mockMasterData,
  getClientStats,
  getQuoteStats,
  getOrderStats,
  getReceiptStats
} from '../data/mockData.js';

// Claves para localStorage
const STORAGE_KEYS = {
  CLIENTS: 'crm_demo_clients',
  QUOTES: 'crm_demo_quotes',
  ORDERS: 'crm_demo_orders',
  RECEIPTS: 'crm_demo_receipts',
  DEMO_RESET: 'crm_demo_reset'
};

// Función para cargar datos desde localStorage o usar datos por defecto
const loadFromStorage = (key, defaultData) => {
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.warn(`Error loading ${key} from localStorage:`, error);
  }
  return defaultData;
};

// Función para guardar datos en localStorage
const saveToStorage = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error(`Error saving ${key} to localStorage:`, error);
    return false;
  }
};

// Función para paginar datos
const paginateData = (data, page = 1, limit = 10, search = '', filters = {}) => {
  let filteredData = [...data];

  // Aplicar búsqueda
  if (search && search.trim()) {
    const searchLower = search.toLowerCase();
    filteredData = filteredData.filter(item => {
      return Object.values(item).some(value => 
        value && value.toString().toLowerCase().includes(searchLower)
      );
    });
  }

  // Aplicar filtros
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      // Verificar si el valor es un string antes de hacer trim
      const filterValue = typeof value === 'string' ? value.trim() : value.toString();
      
      if (filterValue) {
        filteredData = filteredData.filter(item => {
          if (typeof item[key] === 'object' && item[key] !== null) {
            return item[key].toString().toLowerCase().includes(filterValue.toLowerCase());
          }
          if (item[key] !== null && item[key] !== undefined) {
            return item[key].toString().toLowerCase().includes(filterValue.toLowerCase());
          }
          return false;
        });
      }
    }
  });

  // Paginación
  const total = filteredData.length;
  const pages = Math.ceil(total / limit);
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  const paginatedData = filteredData.slice(startIndex, endIndex);

  return {
    data: paginatedData,
    pagination: {
      page,
      limit,
      total,
      pages,
      hasNext: page < pages,
      hasPrev: page > 1
    }
  };
};

// Servicios mock
// Función para mapear datos mock a estructura del frontend
const mapClientData = (client) => {
  return {
    ...client,
    nombre: client.full_name || client.nombre,
    telefono_principal: client.phone || client.telefono_principal,
    ciudad_nombre: client.city || client.ciudad_nombre,
    naturaleza: client.nature === 'persona' ? 'N' : client.nature === 'empresa' ? 'J' : client.nature,
    email: client.email,
    estado: client.state || client.estado,
    created_at: client.created_at,
    updated_at: client.updated_at
  };
};

export const mockClientService = {
  async getClients(params = {}) {
    const clients = loadFromStorage(STORAGE_KEYS.CLIENTS, mockClients);
    const { page = 1, limit = 10, search = '', ...filters } = params;
    
    // Mapear los datos antes de paginar
    const mappedClients = clients.map(mapClientData);
    const result = paginateData(mappedClients, page, limit, search, filters);
    const stats = getClientStats();
    
    return {
      data: {
        data: result.data,
        pagination: result.pagination,
        stats
      }
    };
  },

  async getClient(id) {
    const clients = loadFromStorage(STORAGE_KEYS.CLIENTS, mockClients);
    const client = clients.find(c => c.id === parseInt(id));
    
    if (!client) {
      throw new Error('Cliente no encontrado');
    }
    
    return { data: mapClientData(client) };
  },

  async createClient(clientData) {
    const clients = loadFromStorage(STORAGE_KEYS.CLIENTS, mockClients);
    const newClient = {
      id: Math.max(...clients.map(c => c.id), 0) + 1,
      ...clientData,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    clients.push(newClient);
    saveToStorage(STORAGE_KEYS.CLIENTS, clients);
    
    return { data: mapClientData(newClient) };
  },

  async updateClient(id, clientData) {
    const clients = loadFromStorage(STORAGE_KEYS.CLIENTS, mockClients);
    const index = clients.findIndex(c => c.id === parseInt(id));
    
    if (index === -1) {
      throw new Error('Cliente no encontrado');
    }
    
    clients[index] = {
      ...clients[index],
      ...clientData,
      updated_at: new Date().toISOString()
    };
    
    saveToStorage(STORAGE_KEYS.CLIENTS, clients);
    return { data: mapClientData(clients[index]) };
  },

  async getClientsStats() {
    return { data: getClientStats() };
  },

  async getCities() {
    return { data: mockMasterData.ciudades };
  }
};

export const mockQuotesService = {
  async getQuotes(params = {}) {
    const quotes = loadFromStorage(STORAGE_KEYS.QUOTES, mockQuotes);
    const { page = 1, limit = 10, search = '', ...filters } = params;
    
    const result = paginateData(quotes, page, limit, search, filters);
    const stats = getQuoteStats();
    
    return {
      data: result.data,
      pagination: result.pagination,
      stats
    };
  },

  async getQuote(id) {
    const quotes = loadFromStorage(STORAGE_KEYS.QUOTES, mockQuotes);
    const quote = quotes.find(q => q.id === parseInt(id));
    
    if (!quote) {
      throw new Error('Cotización no encontrada');
    }
    
    return quote;
  },

  async createQuote(quoteData) {
    const quotes = loadFromStorage(STORAGE_KEYS.QUOTES, mockQuotes);
    const clients = loadFromStorage(STORAGE_KEYS.CLIENTS, mockClients);
    const client = clients.find(c => c.id === quoteData.client_id);
    
    const newId = Math.max(...quotes.map(q => q.id), 0) + 1;
    const newQuote = {
      id: newId,
      client_name: client ? client.full_name : '',
      client_email: client ? client.email : '',
      consecutivo: `COT-2024-${String(newId).padStart(3, '0')}`,
      fecha_cotizacion: new Date().toISOString().split('T')[0],
      estado: 'abierta',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...quoteData
    };
    
    quotes.push(newQuote);
    saveToStorage(STORAGE_KEYS.QUOTES, quotes);
    
    return newQuote;
  },

  async updateQuote(id, quoteData) {
    const quotes = loadFromStorage(STORAGE_KEYS.QUOTES, mockQuotes);
    const index = quotes.findIndex(q => q.id === parseInt(id));
    
    if (index === -1) {
      throw new Error('Cotización no encontrada');
    }
    
    quotes[index] = {
      ...quotes[index],
      ...quoteData,
      updated_at: new Date().toISOString()
    };
    
    saveToStorage(STORAGE_KEYS.QUOTES, quotes);
    return quotes[index];
  },

  async getStats() {
    const stats = getQuoteStats();
    return { data: stats };
  },

  async getClients() {
    const clients = loadFromStorage(STORAGE_KEYS.CLIENTS, mockClients);
    return { data: { data: clients.filter(c => c.state === 'active') } };
  },

  async getTiposReferidos() {
    return { data: mockMasterData.tiposReferidos };
  },

  async getReferidos() {
    return { data: mockMasterData.referidos };
  },

  async getCentrosCosto() {
    return { data: mockMasterData.centrosCosto };
  },

  async getFormasPago() {
    return { data: mockMasterData.formasPago };
  },

  async getCiudades() {
    return { data: mockMasterData.ciudades };
  },

  async getTiposInmueble() {
    return { data: mockMasterData.tiposInmueble };
  }
};

export const mockOrdersService = {
  async getOrders(params = {}) {
    const orders = loadFromStorage(STORAGE_KEYS.ORDERS, mockOrders);
    const { page = 1, limit = 10, search = '', ...filters } = params;
    
    const result = paginateData(orders, page, limit, search, filters);
    const stats = getOrderStats();
    
    return {
      data: result.data,
      pagination: result.pagination,
      stats
    };
  },

  async getOrder(id) {
    const orders = loadFromStorage(STORAGE_KEYS.ORDERS, mockOrders);
    const order = orders.find(o => o.id === parseInt(id));
    
    if (!order) {
      throw new Error('Pedido no encontrado');
    }
    
    return { data: order };
  },

  async updateOrder(id, orderData) {
    const orders = loadFromStorage(STORAGE_KEYS.ORDERS, mockOrders);
    const index = orders.findIndex(o => o.id === parseInt(id));
    
    if (index === -1) {
      throw new Error('Pedido no encontrado');
    }
    
    orders[index] = {
      ...orders[index],
      ...orderData,
      updated_at: new Date().toISOString()
    };
    
    saveToStorage(STORAGE_KEYS.ORDERS, orders);
    return { data: orders[index] };
  },

  async getStats() {
    const stats = getOrderStats();
    return { success: true, data: stats };
  }
};

export const mockReceiptsService = {
  async getReceipts(params = {}) {
    const receipts = loadFromStorage(STORAGE_KEYS.RECEIPTS, mockReceipts);
    let filteredReceipts = [...receipts];
    
    // Filtrar por order_id si se proporciona
    if (params.orderId) {
      filteredReceipts = filteredReceipts.filter(r => r.order_id === parseInt(params.orderId));
    }
    
    const { page = 1, limit = 10, search = '', ...filters } = params;
    delete filters.orderId; // Remover orderId de los filtros normales
    
    const result = paginateData(filteredReceipts, page, limit, search, filters);
    const stats = getReceiptStats();
    
    return {
      success: true,
      data: result.data,
      stats
    };
  },

  async createReceipt(receiptData) {
    const receipts = loadFromStorage(STORAGE_KEYS.RECEIPTS, mockReceipts);
    const orders = loadFromStorage(STORAGE_KEYS.ORDERS, mockOrders);
    const clients = loadFromStorage(STORAGE_KEYS.CLIENTS, mockClients);
    
    const order = orders.find(o => o.id === receiptData.order_id);
    const client = order ? clients.find(c => c.id === order.client_id) : null;
    
    const newId = Math.max(...receipts.map(r => r.id), 0) + 1;
    const newReceipt = {
      id: newId,
      consecutivo: `REC-2024-${String(newId).padStart(3, '0')}`,
      cliente_nombre: client ? client.full_name : '',
      cliente_email: client ? client.email : '',
      nro_transaccion: receiptData.nro_transaccion || `TXN-${Math.random().toString(36).substr(2, 8).toUpperCase()}`,
      fecha_creacion: new Date().toISOString().split('T')[0],
      created_at: new Date().toISOString(),
      ...receiptData
    };
    
    receipts.push(newReceipt);
    saveToStorage(STORAGE_KEYS.RECEIPTS, receipts);
    
    return { success: true, data: newReceipt };
  },

  async getStats() {
    const stats = getReceiptStats();
    return { success: true, data: stats };
  },

  async getTiposTransaccion() {
    return { data: mockMasterData.tiposTransaccion };
  },

  async getEntidadesOrigen() {
    return { data: mockMasterData.entidadesOrigen };
  }
};

// Función para resetear datos demo
export const resetDemoData = () => {
  try {
    localStorage.removeItem(STORAGE_KEYS.CLIENTS);
    localStorage.removeItem(STORAGE_KEYS.QUOTES);
    localStorage.removeItem(STORAGE_KEYS.ORDERS);
    localStorage.removeItem(STORAGE_KEYS.RECEIPTS);
    localStorage.setItem(STORAGE_KEYS.DEMO_RESET, new Date().toISOString());
    return true;
  } catch (error) {
    console.error('Error resetting demo data:', error);
    return false;
  }
};

// Función para verificar si estamos en modo demo
export const isDemoMode = () => {
  return localStorage.getItem('crm_demo_mode') === 'true';
};

// Función para activar/desactivar modo demo
export const setDemoMode = (enabled) => {
  if (enabled) {
    localStorage.setItem('crm_demo_mode', 'true');
  } else {
    localStorage.removeItem('crm_demo_mode');
  }
};
