import axios from 'axios';

// Configuración de URL base según el entorno
const getBaseURL = () => {
  // En producción, usar variable de entorno
  if (import.meta.env.VITE_API_URL) {
    return `${import.meta.env.VITE_API_URL}/api`;
  }
  
  // En desarrollo, usar localhost
  if (import.meta.env.DEV) {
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
  timeout: 10000, // 10 segundos de timeout
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Client service functions
export const clientService = {
  getClients: (params = {}) => api.get('/clients', { params }),
  getClient: (id) => api.get(`/clients/${id}`),
  createClient: (data) => api.post('/clients', data),
  updateClient: (id, data) => api.put(`/clients/${id}`, data),
  toggleClientStatus: (id) => api.patch(`/clients/${id}/toggle-status`),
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
  getActividadesComerciales: () => api.get('/clients/actividades-comerciales')
};

export { api };
export default api;
