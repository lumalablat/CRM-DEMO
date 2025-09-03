import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { FiUser, FiLogOut, FiBell, FiSettings, FiMenu, FiChevronDown } from 'react-icons/fi';

export default function Header({ sidebarOpen, setSidebarOpen, showMenuButton = true }) {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="main-header">
      <div className="flex items-center justify-between h-16">
        {/* Left Side - Menu Button & Breadcrumb */}
        <div className="flex items-center">
          {showMenuButton && (
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200"
            >
              <FiMenu className="h-5 w-5" />
            </button>
          )}
          
          <div className="hidden lg:block">
            <nav className="flex" aria-label="Breadcrumb">
              <ol className="inline-flex items-center space-x-1 md:space-x-3">
                <li className="inline-flex items-center">
                  <span className="text-sm font-medium text-gray-500">
                    Sistema CRM
                  </span>
                </li>
                <li>
                  <div className="flex items-center">
                    <FiChevronDown className="w-4 h-4 text-gray-400 rotate-[-90deg]" />
                    <span className="ml-1 text-sm font-medium text-gray-900">
                      Dashboard
                    </span>
                  </div>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        {/* Right Side - Actions & User Menu */}
        <div className="flex items-center space-x-4">
          {/* Notifications */}
          <button className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200">
            <FiBell className="h-5 w-5" />
            <span className="absolute top-1 right-1 block h-2 w-2 bg-red-400 rounded-full"></span>
          </button>

          {/* Settings */}
          <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200">
            <FiSettings className="h-5 w-5" />
          </button>

          {/* Divider */}
          <div className="w-px h-6 bg-gray-300"></div>

          {/* User Menu */}
          <div className="relative flex items-center space-x-3">
            {/* User Avatar */}
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-lime-400 to-lime-500 rounded-full flex items-center justify-center">
                <FiUser className="h-4 w-4 text-gray-800" />
              </div>
              
              <div className="hidden md:block">
                <p className="text-sm font-medium text-gray-900">
                  {user?.nombre || 'Usuario'}
                </p>
                <p className="text-xs text-gray-500">
                  {user?.email || 'usuario@ejemplo.com'}
                </p>
              </div>
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="btn btn-outline btn-sm"
              title="Cerrar sesión"
            >
              <FiLogOut className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}