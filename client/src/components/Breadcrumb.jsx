import { Link, useLocation } from 'react-router-dom';
import { FiHome, FiChevronRight } from 'react-icons/fi';

export default function Breadcrumb() {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  const breadcrumbNameMap = {
    'usuarios': 'Usuarios',
    'cargos': 'Cargos',
    'roles': 'Roles',
    'clientes': 'Clientes',
    'productos': 'Productos',
    'cotizaciones-tienda': 'Cotizaciones Tienda',
    'pedidos-tienda': 'Pedidos Tienda',
    'recibos-caja-tienda': 'Recibos Caja Tienda',
    'proyectos': 'Proyectos',
    'especificaciones': 'Especificaciones',
    'cotizaciones-proyecto': 'Cotizaciones Proyecto',
    'pedidos-proyecto': 'Pedidos Proyecto',
    'recibos-caja-proyecto': 'Recibos Caja Proyecto',
    'marketing': 'Marketing',
    'pqrs': 'PQRs',
    'instalaciones': 'Instalaciones'
  };

  return (
    <nav className="flex items-center space-x-2 mb-6 p-4 bg-white rounded-lg shadow-sm border border-gray-200">
      <Link to="/" className="flex items-center text-gray-600 hover:text-[#CCDD26] transition-colors">
        <FiHome className="h-4 w-4 mr-2" />
        <span className="font-medium">Inicio</span>
      </Link>
      
      {pathnames.map((value, index) => {
        const last = index === pathnames.length - 1;
        const to = `/${pathnames.slice(0, index + 1).join('/')}`;
        const name = breadcrumbNameMap[value] || value;

        return last ? (
          <div key={to} className="flex items-center">
            <FiChevronRight className="h-4 w-4 mx-2 text-gray-400" />
            <span className="text-[#00312D] font-semibold">{name}</span>
          </div>
        ) : (
          <Link key={to} to={to} className="flex items-center text-gray-600 hover:text-[#CCDD26] transition-colors">
            <FiChevronRight className="h-4 w-4 mx-2 text-gray-400" />
            <span className="font-medium">{name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
