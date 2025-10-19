import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => {
    // Al inicializar, verificar si es un token demo válido
    const storedToken = localStorage.getItem('token');
    if (storedToken && storedToken.startsWith('demo_token_')) {
      console.log('🔍 AuthProvider - Token demo encontrado al inicializar');
      return storedToken;
    }
    return storedToken;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      // Si es un token demo, no verificar con el servidor
      if (token.startsWith('demo_token_')) {
        console.log('🔍 Token demo detectado - saltando verificación');
        setUser({
          id: 1,
          full_name: 'Usuario Demo',
          email: localStorage.getItem('demo_user_email') || 'admin@demo.com',
          document: '12345678',
          document_type: 'CC',
          state: 'active',
          tipo_usuario: 'admin',
          job_id: 1,
          roles: ['admin'] // Agregar roles para compatibilidad
        });
        setLoading(false);
      } else {
        verifyToken();
      }
    } else {
      setLoading(false);
    }
  }, [token]);

  const verifyToken = async () => {
    try {
      const response = await authService.verify();
      if (response.valid) {
        setUser(response.user);
      } else {
        logout();
      }
    } catch (error) {
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      console.log('🔍 AuthContext - Iniciando login para:', email);
      const response = await authService.login({ email, password });
      console.log('🔍 AuthContext - Respuesta recibida:', response);
      
      if (response && response.token && response.user) {
        setToken(response.token);
        setUser(response.user);
        localStorage.setItem('token', response.token);
        console.log('🔍 AuthContext - Login exitoso, token guardado');
        return response;
      } else {
        throw new Error('Respuesta de login inválida');
      }
    } catch (error) {
      console.error('🔍 AuthContext - Error en login:', error);
      throw error;
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    isAuthenticated: !!token
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
