import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import logo from '../assets/LogoFokuss.png';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#00312D] via-[#002420] to-[#001A17] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo/Brand */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center mb-6">
            <img 
              src={logo} 
              alt="Fokuss Logo" 
              className="w-12 h-12 object-contain"
              style={{
                width: '3rem !important',
                height: '3rem !important',
                maxWidth: '3rem !important',
                maxHeight: '3rem !important',
                minWidth: '3rem !important',
                minHeight: '3rem !important'
              }}
            />
          </div>
          <h1 className="text-3xl font-bold text-[#CCFF26] mb-4">Fokuss App</h1>
        </div>

        {/* Login Form */}
        <div className="bg-white rounded-xl shadow-2xl p-8 fade-in">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Email Field */}
            <div className="flex flex-col items-center">
              <label htmlFor="email" className="block text-base font-medium text-[#CCFF26] mb-4">
                <FiMail className="inline mr-3" />
                Correo Electrónico
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-1/5 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#CCDD26] focus:border-[#CCDD26] transition-all duration-200 text-base"
                placeholder="admin@crm.com"
                required
              />
            </div>

            {/* Password Field */}
            <div className="flex flex-col items-center">
              <label htmlFor="password" className="block text-base font-medium text-[#CCFF26] mb-4">
                <FiLock className="inline mr-3" />
                Contraseña
              </label>
              <div className="relative w-1/5">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#CCDD26] focus:border-[#CCDD26] transition-all duration-200 text-base"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-[#00312D] transition-colors ml-2"
                >
                  {showPassword ? <FiEyeOff size={20} /> : <FiEye size={20} />}
                </button>
              </div>
              {/* Forgot Password Link */}
              <div className="mt-3 text-center">
                <Link 
                  to="/forgot-password" 
                  className="text-sm text-[#CCFF26] hover:text-[#B8C722] transition-colors"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-base">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <div className="flex justify-center pt-4">
              <button
                type="submit"
                disabled={loading}
                className="w-1/5 px-4 py-3 bg-[#CCDD26] text-[#00312D] rounded-full font-bold text-xl hover:bg-[#B8C722] hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#00312D] mr-2"></div>
                    Iniciando sesión...
                  </div>
                ) : (
                  'Iniciar Sesión'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
