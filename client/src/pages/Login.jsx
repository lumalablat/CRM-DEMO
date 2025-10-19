import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import logo from '../assets/LogoLuma.png';

export default function Login() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    // Prevenir recarga de página de cualquier manera
    e.preventDefault();
    e.stopPropagation();
    
    setLoading(true);
    setError('');

    console.log('🚀 INICIO - handleSubmit llamado con:', formData);
    
    // Verificar si son credenciales demo antes de limpiar
    const demoCredentials = [
      { email: 'admin@demo.com', password: 'demo123' },
      { email: 'admin@crm.com', password: 'admin123' }
    ];
    
    const isDemoCredential = demoCredentials.find(
      cred => cred.email === formData.email && cred.password === formData.password
    );
    
    // Solo limpiar tokens si NO son credenciales demo
    if (!isDemoCredential) {
      console.log('🔍 No son credenciales demo - limpiando tokens anteriores');
      localStorage.removeItem('token');
      localStorage.removeItem('crm_demo_mode');
    } else {
      console.log('🔍 Credenciales demo detectadas - manteniendo configuración demo');
    }

    try {
      console.log('🔍 Intentando login con:', formData.email);
      const result = await login(formData.email, formData.password);
      console.log('🔍 Login exitoso, redirigiendo a /clientes:', result);
      
      // Solo navegar si el login fue exitoso
      if (result && result.token) {
        navigate('/clientes');
      } else {
        throw new Error('Login falló - no se recibió token');
      }
    } catch (error) {
      console.error('🔍 Login error capturado:', {
        error,
        message: error.message,
        code: error.code,
        status: error.response?.status,
        responseData: error.response?.data,
        stack: error.stack
      });
      
      // Mostrar mensaje de error apropiado según el tipo de error
      if (error.message && error.message.includes('modo demo')) {
        setError('Credenciales inválidas para el modo demo. Usa: admin@demo.com / demo123');
      } else if (error.code === 'ERR_NETWORK' || error.response?.status >= 500) {
        setError('Error de conexión. Usa las credenciales demo: admin@demo.com / demo123');
      } else {
        setError(`Error: ${error.message || 'Credenciales inválidas. Por favor, verifica tu email y contraseña.'}`);
      }
    } finally {
      setLoading(false);
      console.log('🔍 FIN - handleSubmit finalizado');
    }
  };

  return (
    <div className="login-container">
      <div className="login-card animate-scale-in">
        {/* Logo Section */}
        <div className="login-logo">
          <div className="flex justify-center mb-6">
            <div className="logo-container-modern">
              <img
                src={logo}
                alt="Luma Logo"
                className="w-14 h-14 object-contain"
              />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Bienvenido a Luma
          </h1>
          <p className="text-gray-600 text-sm">
            Inicia sesión para acceder a tu cuenta
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="login-form" noValidate>
          {/* Email Field */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Correo electrónico
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <FiMail className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="input-modern pl-12"
                placeholder="tu@email.com"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Contraseña
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <FiLock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={formData.password}
                onChange={handleChange}
                className="input-modern pl-12 pr-12"
                placeholder="Tu contraseña"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-4 flex items-center"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <FiEyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600 transition-colors" />
                ) : (
                  <FiEye className="h-5 w-5 text-gray-400 hover:text-gray-600 transition-colors" />
                )}
              </button>
            </div>
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 text-turquoise-medium focus:ring-turquoise-medium border-gray-300 rounded transition-colors"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
                Recordarme
              </label>
            </div>

            <div className="text-sm">
              <Link
                to="/forgot-password"
                className="font-medium text-gray-600 hover:text-gray-900 transition-colors"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-lg w-full"
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Iniciando sesión...
              </div>
            ) : (
              'Iniciar sesión'
            )}
          </button>
        </form>

        {/* Demo Info */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">
                Modo Demo Disponible
              </h3>
              <div className="mt-2 text-sm text-blue-700">
                <p>Si hay problemas de conexión, usa estas credenciales:</p>
                <div className="mt-1 font-mono text-xs">
                  <div>Email: <span className="font-semibold">admin@demo.com</span></div>
                  <div>Contraseña: <span className="font-semibold">demo123</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-center text-sm text-gray-600">
            ¿No tienes una cuenta?{' '}
            <span className="font-medium text-gray-900">
              Contacta al administrador
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}