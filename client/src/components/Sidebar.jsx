import { NavLink } from 'react-router-dom';
import { 
  FiUsers, FiBriefcase, FiShield, FiHome, FiPackage,
  FiFileText, FiShoppingCart, FiCreditCard,
  FiFolder, FiFile, FiDollarSign, FiTrendingUp,
  FiMessageSquare, FiSettings, FiX, FiDatabase,
  FiUserCheck, FiClipboard, FiTruck, FiActivity
} from 'react-icons/fi';

const menuItems = [
  {
    title: '📊 INFORMACIÓN BASE',
    items: [
      { name: '👥 Usuarios', path: '/usuarios', icon: FiUsers },
      { name: '💼 Cargos', path: '/cargos', icon: FiBriefcase },
      { name: '🔐 Roles', path: '/roles', icon: FiShield },
      { name: '🏢 Clientes', path: '/clientes', icon: FiHome },
      { name: '📦 Productos', path: '/productos', icon: FiPackage },
    ]
  },
  {
    title: '🏪 GESTIÓN TIENDAS',
    items: [
      { name: '📋 Cotizaciones', path: '/cotizaciones-tienda', icon: FiFileText },
      { name: '📝 Pedidos', path: '/pedidos-tienda', icon: FiShoppingCart },
      { name: '🧾 Recibo de caja', path: '/recibos-caja-tienda', icon: FiCreditCard },
    ]
  },
  {
    title: '🏗️ GESTIÓN PROYECTOS',
    items: [
      { name: '📁 Proyectos', path: '/proyectos', icon: FiFolder },
      { name: '📄 Especificaciones', path: '/especificaciones', icon: FiFile },
      { name: '📋 Cotizaciones', path: '/cotizaciones-proyecto', icon: FiFileText },
      { name: '📝 Pedidos', path: '/pedidos-proyecto', icon: FiShoppingCart },
      { name: '🧾 Recibos de caja', path: '/recibos-caja-proyecto', icon: FiCreditCard },
    ]
  },
  {
    title: '📈 MARKETING',
    items: [
      { name: '📈 Marketing', path: '/marketing', icon: FiTrendingUp },
    ]
  },
  {
    title: '🔧 SERVICIOS',
    items: [
      { name: '📞 PQRs', path: '/pqrs', icon: FiMessageSquare },
      { name: '🔧 Instalaciones', path: '/instalaciones', icon: FiSettings },
    ]
  }
];

export default function Sidebar({ open, setOpen }) {
  return (
    <div className="h-full bg-white shadow-lg">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 bg-[#00312D]">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-[#CCDD26] rounded-lg flex items-center justify-center">
            <FiDatabase size={20} className="text-[#00312D]" />
          </div>
          <h2 className="text-lg font-bold text-white">CRM Sistema</h2>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto">
        {menuItems.map((section, sectionIndex) => (
          <div key={sectionIndex} className="space-y-2">
            <h3 className="px-3 text-xs font-semibold text-[#00312D] uppercase tracking-wider bg-[#CCDD26]/10 py-2 rounded-lg">
              {section.title}
            </h3>
            <div className="space-y-1">
              {section.items.map((item, itemIndex) => (
                <NavLink
                  key={itemIndex}
                  to={item.path}
                  className={({ isActive }) => `
                    group flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-all duration-200
                    ${isActive 
                      ? 'bg-[#CCDD26] text-[#00312D] shadow-md' 
                      : 'text-gray-700 hover:bg-[#CCDD26]/10 hover:text-[#00312D]'
                    }
                  `}
                >
                  <item.icon className="mr-3 h-5 w-5 flex-shrink-0" />
                  <span className="truncate">{item.name}</span>
                  {({ isActive }) => isActive && (
                    <div className="ml-auto w-2 h-2 bg-[#00312D] rounded-full"></div>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-gray-200">
        <div className="bg-[#CCDD26]/10 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <FiActivity className="h-4 w-4 text-[#00312D]" />
            <span className="text-xs font-medium text-[#00312D]">Sistema Activo</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">Versión 1.0.0</p>
        </div>
      </div>
    </div>
  );
}
