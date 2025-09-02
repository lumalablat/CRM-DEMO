import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { FiUser, FiLogOut, FiBell, FiSettings } from 'react-icons/fi';

export default function Header({ sidebarOpen, setSidebarOpen, showMenuButton = true }) {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 px-4 sm:px-6 py-4 sticky top-0 z-30">
      <div className="flex items-center justify-between">
        {/* Left side */}
        <div className="flex items-center space-x-3 sm:space-x-4">
          {showMenuButton && (
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg text-gray-600 hover:text-[#00312D] hover:bg-gray-100 transition-colors lg:hidden"
            >
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}
          
          <div className="hidden md:block">
            <h1 className="text-lg sm:text-xl font-semibold text-[#00312D]">Sistema CRM</h1>
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          {/* Notifications */}
          <button className="p-2 rounded-lg text-gray-600 hover:text-[#00312D] hover:bg-gray-100 transition-colors relative">
            <FiBell size={18} className="sm:w-5 sm:h-5" />
            <span className="absolute -top-1 -right-1 bg-[#CCDD26] text-[#00312D] text-xs rounded-full w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center font-semibold">
              3
            </span>
          </button>

          {/* Settings */}
          <button className="p-2 rounded-lg text-gray-600 hover:text-[#00312D] hover:bg-gray-100 transition-colors">
            <FiSettings size={18} className="sm:w-5 sm:h-5" />
          </button>

          {/* User Menu */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium text-gray-900 truncate max-w-32 lg:max-w-40">
                {user?.full_name || 'Usuario'}
              </p>
              <p className="text-xs text-gray-500 truncate max-w-32 lg:max-w-40">
                {user?.email || 'usuario@crm.com'}
              </p>
            </div>
            
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-[#CCDD26] rounded-full flex items-center justify-center">
                <FiUser size={14} className="text-[#00312D] sm:w-4 sm:h-4" />
              </div>
              
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg text-gray-600 hover:text-red-600 hover:bg-red-50 transition-colors"
                title="Cerrar sesión"
              >
                <FiLogOut size={16} className="sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
