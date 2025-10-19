import { NavLink } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { 
  FiUsers, 
  FiBriefcase, 
  FiShield, 
  FiHome, 
  FiPackage, 
  FiFileText, 
  FiShoppingCart, 
  FiCreditCard, 
  FiFolder, 
  FiFile, 
  FiDollarSign, 
  FiTrendingUp, 
  FiMessageSquare, 
  FiSettings,
  FiDatabase,
  FiUserCheck,
  FiClipboard,
  FiTruck,
  FiActivity,
  FiLayers,
  FiChevronsLeft,
  FiChevronsRight
} from 'react-icons/fi';
import logo from '../assets/LogoLuma.png';
import { demoClientService } from '../services/demoApiService';
import { demoOrdersService } from '../services/demoApiService';
import DemoModeToggle from './DemoModeToggle';


const projectsSection = [
  { 
    name: 'Proyectos', 
    href: '/proyectos', 
    icon: FiFolder,
    badge: { text: '12', variant: 'warning' }
  },
  { 
    name: 'Especificaciones', 
    href: '/especificaciones', 
    icon: FiClipboard,
    badge: null
  },
  { 
    name: 'Cotizaciones Proyecto', 
    href: '/cotizaciones-proyecto', 
    icon: FiFileText,
    badge: { text: '8', variant: 'success' }
  },
  { 
    name: 'Pedidos Proyecto', 
    href: '/pedidos-proyecto', 
    icon: FiCreditCard,
    badge: null
  },
  { 
    name: 'Recibos Caja Proyecto', 
    href: '/recibos-caja-proyecto', 
    icon: FiDollarSign,
    badge: null
  }
];

// storeSection se creará dinámicamente en el componente

const otherSection = [
  { 
    name: 'Gestión de Pedidos', 
    href: '/gestion-pedidos', 
    icon: FiLayers,
    badge: null
  },
  { 
    name: 'Marketing', 
    href: '/marketing', 
    icon: FiTrendingUp,
    badge: null
  },
  { 
    name: 'PQRs', 
    href: '/pqrs', 
    icon: FiMessageSquare,
    badge: { text: '3', variant: 'error' }
  },
  { 
    name: 'Instalaciones', 
    href: '/instalaciones', 
    icon: FiActivity,
    badge: null
  }
];

function SidebarBadge({ badge, collapsed }) {
  if (!badge) return null;

  const variants = {
    success: 'bg-green-100 text-green-800',
    warning: 'bg-yellow-100 text-yellow-800',
    error: 'bg-red-100 text-red-800',
    info: 'bg-blue-100 text-blue-800'
  };

  if (collapsed) {
    // Badge pequeño cuando está colapsado (punto)
    return (
      <span className={`absolute top-1 right-1 w-2 h-2 rounded-full ${variants[badge.variant].replace('100', '500')}`} />
    );
  }

  return (
    <span className={`ml-auto inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${variants[badge.variant]}`}>
      {badge.text}
    </span>
  );
}

function SidebarSection({ title, items, collapsed }) {
  return (
    <div className="mb-8">
      {title && !collapsed && (
        <h3 className={`px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 ${title === 'Proyectos' ? 'mt-6' : ''}`}>
          {title}
        </h3>
      )}
      <nav className="space-y-1">
        {items.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            title={collapsed ? item.name : ''}
            className={({ isActive }) =>
              `sidebar-nav-item relative ${isActive ? 'active' : ''} ${collapsed ? 'sidebar-nav-item-collapsed' : ''}`
            }
          >
            <item.icon className={`flex-shrink-0 h-5 w-5 ${collapsed ? '' : 'mr-3'}`} />
            {!collapsed && (
              <>
                <span className="flex-1 text-sm font-medium">{item.name}</span>
                <SidebarBadge badge={item.badge} collapsed={collapsed} />
              </>
            )}
            {collapsed && <SidebarBadge badge={item.badge} collapsed={collapsed} />}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default function Sidebar({ open, setOpen, collapsed, setCollapsed }) {
  const [clientsStats, setClientsStats] = useState({ activos: 0 });
  const [ordersStats, setOrdersStats] = useState({ pendientes: 0 });

  // Obtener estadísticas de clientes
  useEffect(() => {
    const fetchClientsStats = async () => {
      try {
        const response = await demoClientService.getClientsStats();
        console.log('🔍 Sidebar - Clients stats response:', response);
        
        // Manejar tanto respuesta real como demo
        if (response.data) {
          if (response.data.success && response.data.data) {
            // Estructura del servicio real: { data: { success: true, data: {...} } }
            setClientsStats(response.data.data);
          } else {
            // Estructura del servicio demo: { data: {...} } (directamente las stats)
            setClientsStats(response.data);
          }
        }
      } catch (error) {
        console.error('Error fetching clients stats:', error);
        // Mantener valor por defecto en caso de error
      }
    };

    fetchClientsStats();
  }, []);

  // Obtener estadísticas de pedidos
  useEffect(() => {
    const fetchOrdersStats = async () => {
      try {
        const response = await demoOrdersService.getStats();
        console.log('🔍 Sidebar - Orders stats response:', response);
        
        // Manejar tanto respuesta real como demo
        if (response) {
          if (response.success && response.data) {
            // Estructura del servicio: { success: true, data: {...} }
            setOrdersStats(response.data);
          } else if (response.data) {
            // Estructura alternativa
            setOrdersStats(response.data);
          }
        }
      } catch (error) {
        console.error('Error fetching orders stats:', error);
        // Mantener valor por defecto en caso de error
      }
    };

    fetchOrdersStats();
  }, []);

  // Actualizar la navegación con las estadísticas dinámicas
  const navigationWithStats = [
    { 
      name: 'Dashboard', 
      href: '/', 
      icon: FiHome,
      badge: null
    },
    { 
      name: 'Clientes', 
      href: '/clientes', 
      icon: FiUsers,
      badge: { text: clientsStats.activos.toString(), variant: 'info' }
    },
    { 
      name: 'Usuarios', 
      href: '/usuarios', 
      icon: FiUserCheck,
      badge: null
    },
    { 
      name: 'Cargos', 
      href: '/cargos', 
      icon: FiBriefcase,
      badge: null
    },
    { 
      name: 'Roles', 
      href: '/roles', 
      icon: FiShield,
      badge: null
    },
    { 
      name: 'Productos', 
      href: '/productos', 
      icon: FiPackage,
      badge: { text: '156', variant: 'info' }
    }
  ];

  // Sección de tienda con estadísticas dinámicas
  const storeSectionWithStats = [
    { 
      name: 'Cotizaciones Tienda', 
      href: '/cotizaciones-tienda', 
      icon: FiShoppingCart,
      badge: null
    },
    { 
      name: 'Pedidos Tienda', 
      href: '/pedidos-tienda', 
      icon: FiTruck,
      badge: ordersStats.pendientes > 0 ? { text: ordersStats.pendientes.toString(), variant: 'warning' } : null
    },
    { 
      name: 'Recibos Caja Tienda', 
      href: '/recibos-caja-tienda', 
      icon: FiDollarSign,
      badge: null
    }
  ];

  return (
    <>
      {/* Mobile overlay */}
      <div 
        className={`fixed inset-0 bg-black bg-opacity-50 transition-opacity lg:hidden ${
          open ? 'opacity-100 z-30' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setOpen(false)}
      />

      {/* Sidebar */}
      <div className={`sidebar-modern ${open ? 'open' : ''} ${collapsed ? 'sidebar-collapsed' : ''} animate-slide-in-left`}>
        {/* Logo Section */}
        <div className={`flex items-center h-16 border-b border-gray-700 ${collapsed ? 'justify-center px-4' : 'justify-between px-6'}`}>
          {!collapsed && (
            <>
              {/* Logo y título cuando está expandido */}
              <div className="flex items-center">
                <div className="w-8 h-8 bg-gradient-to-br from-turquoise-medium to-turquoise-light rounded-lg flex items-center justify-center">
                  <img
                    src={logo}
                    alt="Luma Logo"
                    className="w-5 h-5 object-contain"
                  />
                </div>
                <span className="ml-3 text-lg font-bold text-white">
                  Luma APP
                </span>
              </div>
              
              {/* Toggle Button - Desktop only cuando está expandido */}
              <button
                onClick={() => setCollapsed(!collapsed)}
                className="hidden lg:flex p-1.5 rounded-md text-turquoise-medium hover:text-turquoise-light hover:bg-gray-700 transition-colors"
                title="Contraer menú"
              >
                <FiChevronsLeft className="h-5 w-5" />
              </button>
            </>
          )}
          
          {collapsed && (
            /* Logo clickeable cuando está colapsado - Desktop */
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex items-center justify-center hover:opacity-80 transition-opacity"
              title="Expandir menú"
            >
              <div className="w-8 h-8 bg-gradient-to-br from-lime-400 to-lime-500 rounded-lg flex items-center justify-center">
                <img
                  src={logo}
                  alt="Luma Logo"
                  className="w-5 h-5 object-contain"
                />
              </div>
            </button>
          )}
          
          {/* Logo estático para mobile */}
          <div className="flex lg:hidden items-center">
            <div className="w-8 h-8 bg-gradient-to-br from-lime-400 to-lime-500 rounded-lg flex items-center justify-center">
              <img
                src={logo}
                alt="Luma Logo"
                className="w-5 h-5 object-contain"
              />
            </div>
            <span className="ml-3 text-lg font-bold text-white">
              Luma APP
            </span>
          </div>
          
          {/* Mobile close button */}
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {/* Main Navigation */}
          <SidebarSection items={navigationWithStats} collapsed={collapsed} />

          {/* Store Section */}
          <SidebarSection title="Tienda" items={storeSectionWithStats} collapsed={collapsed} />

          {/* Projects Section */}
          <SidebarSection title="Proyectos" items={projectsSection} collapsed={collapsed} />

          {/* Other Section */}
          <SidebarSection title="Otros" items={otherSection} collapsed={collapsed} />
        </div>

        {/* Demo Mode Toggle */}
        {!collapsed && (
          <div className="p-4 border-t border-gray-700">
            <DemoModeToggle />
          </div>
        )}

        {/* Footer */}
        {!collapsed && (
          <div className="p-4 border-t border-gray-700">
            <div className="flex items-center px-3 py-2 text-sm text-gray-400">
              <FiDatabase className="h-4 w-4 mr-2" />
              <span>v2.1.0</span>
            </div>
          </div>
        )}
        
        {collapsed && (
          <div className="p-4 border-t border-gray-700 flex justify-center">
            <FiDatabase className="h-4 w-4 text-gray-400" title="v2.1.0" />
          </div>
        )}
      </div>
    </>
  );
}