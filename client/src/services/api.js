import axios from 'axios';

// Configuración de URL base según el entorno
const getBaseURL = () => {
  // En producción, usar variable de entorno
  if (import.meta.env.VITE_API_URL) {
    return `${import.meta.env.VITE_API_URL}/api`;
  }
  
  // En desarrollo, detectar si estamos accediendo desde IP de red
  if (import.meta.env.DEV) {
    // Si la URL actual contiene una IP de red, usar esa IP para la API
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return `http://${window.location.hostname}:3000/api`;
    }
    // Si es localhost, usar localhost
    return 'http://localhost:3000/api';
  }
  
  // Fallback para producción si no hay variable de entorno
  return '/api';
};

const api = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 segundos de timeout para consultas complejas
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    console.log('🔍 Debug - Token encontrado:', token ? 'Sí' : 'No');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('🔍 Debug - Header Authorization agregado');
    } else {
      console.warn('⚠️ No se encontró token de autenticación');
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors and string responses
api.interceptors.response.use(
  (response) => {
    // Si response.data es un string, intentar parsearlo como JSON
    if (typeof response.data === 'string') {
      try {
        response.data = JSON.parse(response.data);
      } catch (parseError) {
        console.warn('No se pudo parsear response.data como JSON:', parseError);
      }
    }
    return response;
  },
  (error) => {
    console.log('🔍 Interceptor - Error capturado:', {
      status: error.response?.status,
      url: error.config?.url,
      method: error.config?.method,
      isDemoMode: localStorage.getItem('crm_demo_mode') === 'true',
      hasDemoToken: localStorage.getItem('token')?.startsWith('demo_token_')
    });
    
    // NO redirigir si está en modo demo o tiene token demo
    const isDemoMode = localStorage.getItem('crm_demo_mode') === 'true';
    const hasDemoToken = localStorage.getItem('token')?.startsWith('demo_token_');
    
    if (error.response?.status === 401 && 
        error.config?.url !== '/auth/login' && 
        !isDemoMode && 
        !hasDemoToken) {
      console.log('🔍 Redirigiendo a login por error 401 (no es modo demo)');
      localStorage.removeItem('token');
      window.location.href = '/login';
    } else if (error.response?.status === 401) {
      console.log('🔍 Error 401 ignorado - modo demo activo o llamada de login');
    }
    
    // No interferir con el manejo de errores de login
    return Promise.reject(error);
  }
);

// Client service functions
export const clientService = {
  getClients: (params = {}) => api.get('/clients', { params }),
  getClient: (id) => api.get(`/clients/${id}`),
  createClient: (data) => api.post('/clients', data),
  updateClient: (id, data) => api.put(`/clients/${id}`, data),
  getCities: () => api.get('/clients/cities/list'),
  getClientsStats: () => api.get('/clients/stats'),
  exportClients: (params = {}) => {
    return api.get('/clients/export/excel', { 
      params,
      responseType: 'blob' // Para manejar archivos binarios
    });
  },
  // Nuevos endpoints para formulario de edición
  getCountries: () => api.get('/clients/countries'),
  getDepartments: (countryCode) => api.get(`/clients/departments/${countryCode}`),
  getCitiesByDepartment: (departmentCode) => api.get(`/clients/cities/department/${departmentCode}`),
  getCityLocationInfo: (daneCode) => api.get(`/clients/cities/location/${daneCode}`),
  getDocumentsTypes: () => api.get('/clients/documents-types'),
  getOrigins: () => api.get('/clients/origins'),
  getTiposRetencion: () => api.get('/clients/tipos-retencion'),
  getTiposRespFiscal: () => api.get('/clients/tipos-resp-fiscal'),
  getCostCenters: () => api.get('/clients/cost-centers'),
  getActividadesComerciales: () => api.get('/clients/actividades-comerciales'),
  sendClientToSAG: (id) => api.post(`/clients/${id}/send-to-sag`),
  canDeleteClient: (id) => api.get(`/clients/${id}/can-delete`),
  deleteClient: (id) => api.delete(`/clients/${id}`)
};

export { api };
export default api;
