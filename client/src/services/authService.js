import api from './api';
import { isDemoMode } from './mockService.js';

// Usuario demo para cuando no hay conexión a la base de datos
const DEMO_USER = {
  id: 1,
  full_name: 'Usuario Demo',
  email: 'admin@demo.com',
  document: '12345678',
  document_type: 'CC',
  state: 'active',
  tipo_usuario: 'admin',
  job_id: 1,
  roles: ['admin'] // Agregar roles para compatibilidad con verificaciones del frontend
};

export const authService = {
  async login(credentials) {
    console.log('🚀 authService.login iniciado con:', credentials.email);
    
    // Verificar credenciales demo ANTES de hacer la llamada real
    const { email, password } = credentials;
    const demoCredentials = [
      { email: 'admin@demo.com', password: 'demo123' },
      { email: 'admin@crm.com', password: 'admin123' }
    ];
    
    const isDemoCredential = demoCredentials.find(
      cred => cred.email === email && cred.password === password
    );
    
    console.log('🔍 Verificando credenciales demo ANTES de llamada:', { isDemoCredential, email, password });
    
    // Si son credenciales demo, usar modo demo inmediatamente - SIN LLAMAR AL SERVIDOR
    if (isDemoCredential) {
      console.log('✅ Credenciales demo detectadas - MODO DEMO ACTIVADO - SIN LLAMADA AL SERVIDOR');
      
      // Limpiar cualquier token anterior inmediatamente
      localStorage.removeItem('token');
      localStorage.setItem('crm_demo_mode', 'true');
      localStorage.setItem('demo_user_email', email);
      
      const demoToken = `demo_token_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const demoResponse = {
        success: true,
        token: demoToken,
        user: {
          ...DEMO_USER,
          email: email // Usar el email que se ingresó
        },
        message: 'Login exitoso (modo demo)'
      };
      
      console.log('✅ Respuesta demo generada inmediatamente:', demoResponse);
      
      // Establecer el token inmediatamente para evitar verificaciones
      localStorage.setItem('token', demoToken);
      
      return demoResponse;
    }
    
    try {
      // Intentar login real primero
      console.log('🔍 Intentando conexión real a API...');
      const response = await api.post('/auth/login', credentials);
      console.log('✅ Login real exitoso:', response.data);
      return response.data;
    } catch (error) {
      console.log('❌ Error en login real:', {
        code: error.code,
        status: error.response?.status,
        message: error.message,
        responseData: error.response?.data
      });
      
      // Detectar cualquier tipo de error que sugiera problemas de BD
      const isServerError = error.response?.status === 500 || error.response?.status >= 500;
      const isNetworkError = error.code === 'ERR_NETWORK';
      const isConnectionError = error.message?.includes('ECONNREFUSED') || 
                               error.message?.includes('Network Error') ||
                               error.message?.includes('timeout');
      
      console.log('🔍 Tipo de error detectado:', { 
        isServerError, 
        isNetworkError, 
        isConnectionError,
        status: error.response?.status
      });
      
      // Para errores de servidor/conexión, sugerir credenciales demo
      if (isServerError || isNetworkError || isConnectionError) {
        const errorMessage = 'Error de conexión a la base de datos. Usa las credenciales demo: admin@demo.com / demo123';
        console.log('❌ Lanzando error con sugerencia demo:', errorMessage);
        throw new Error(errorMessage);
      }
      
      // Re-lanzar error original para otros casos (credenciales incorrectas)
      console.log('❌ Re-lanzando error original - credenciales no válidas');
      throw error;
    }
  },

  async logout() {
    try {
      const response = await api.post('/auth/logout');
      return response.data;
    } catch (error) {
      // En modo demo, simplemente retornar éxito
      if (isDemoMode() || error.code === 'ERR_NETWORK') {
        return { success: true, message: 'Logout exitoso (modo demo)' };
      }
      throw error;
    }
  },

  async verify() {
    // Verificar si es token demo ANTES de hacer llamada al servidor
    const token = localStorage.getItem('token');
    const isDemoToken = token && token.startsWith('demo_token_');
    
    if (isDemoToken) {
      console.log('🔍 Token demo detectado en verify - saltando llamada al servidor');
      return {
        valid: true,
        user: {
          ...DEMO_USER,
          email: localStorage.getItem('demo_user_email') || 'admin@demo.com'
        }
      };
    }
    
    try {
      const response = await api.get('/auth/verify');
      return response.data;
    } catch (error) {
      console.log('🔍 Debug - Error en verify:', {
        code: error.code,
        status: error.response?.status,
        message: error.message
      });
      
      // En caso de error, verificar si está en modo demo
      const isError = error.code === 'ERR_NETWORK' || error.response?.status >= 500;
      
      if (isError) {
        return {
          valid: false,
          user: null
        };
      }
      
      throw error;
    }
  }
};
