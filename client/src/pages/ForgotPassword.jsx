import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiMail, FiArrowLeft } from 'react-icons/fi';
import logo from '../assets/LogoFokuss.png';
import { api } from '../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await api.post('/auth/forgot-password', { email });
      setMessage(response.data.message);
      setEmail('');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al procesar la solicitud');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#00312D] via-[#002420] to-[#001A17] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo/Brand */}
        <div className="text-center mb-8">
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
          <h1 className="text-3xl font-bold text-[#CCFF26] mb-4">Recuperar Contraseña</h1>
        </div>

        {/* Form */}
        <div className="bg-white rounded-xl shadow-2xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-base font-medium text-[#00312D] mb-3">
                <FiMail className="inline mr-2" />
                Correo Electrónico
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#CCDD26] focus:border-[#CCDD26] transition-all duration-200 text-base"
                placeholder="admin@crm.com"
                required
              />
            </div>

            {/* Success Message */}
            {message && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-base">
                {message}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-base">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-3 bg-[#CCDD26] text-[#00312D] rounded-full font-bold text-lg hover:bg-[#B8C722] hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#00312D] mr-2"></div>
                  Enviando...
                </div>
              ) : (
                'Enviar Enlace de Recuperación'
              )}
            </button>

            {/* Back to Login */}
            <div className="text-center pt-4">
              <Link 
                to="/login" 
                className="inline-flex items-center text-[#00312D] hover:text-[#002420] transition-colors"
              >
                <FiArrowLeft className="mr-2" />
                Volver al Login
              </Link>
            </div>
          </form>
        </div>

        {/* Instructions */}
        <div className="mt-6 text-center text-white text-sm">
          <p>Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.</p>
        </div>
      </div>
    </div>
  );
}
