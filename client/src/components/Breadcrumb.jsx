import { useLocation, Link } from 'react-router-dom';
import { FiChevronRight, FiHome } from 'react-icons/fi';

export default function Breadcrumb() {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  const breadcrumbNameMap = {
    '/': 'Dashboard',
    '/clientes': 'Clientes',
    '/usuarios': 'Usuarios',
    '/cargos': 'Cargos',
    '/roles': 'Roles',
    '/productos': 'Productos',
    '/cotizaciones-tienda': 'Cotizaciones Tienda',
    '/pedidos-tienda': 'Pedidos Tienda',
    '/recibos-caja-tienda': 'Recibos Caja Tienda',
    '/proyectos': 'Proyectos',
    '/especificaciones': 'Especificaciones',
    '/cotizaciones-proyecto': 'Cotizaciones Proyecto',
    '/pedidos-proyecto': 'Pedidos Proyecto',
    '/recibos-caja-proyecto': 'Recibos Caja Proyecto',
    '/marketing': 'Marketing',
    '/pqrs': 'PQRs',
    '/instalaciones': 'Instalaciones'
  };

  const getBreadcrumbName = (pathname) => {
    return breadcrumbNameMap[pathname] || pathname.charAt(1).toUpperCase() + pathname.slice(2);
  };

  return (
    <nav className="flex mb-6" aria-label="Breadcrumb">
      <ol className="inline-flex items-center space-x-1 md:space-x-3">
        <li className="inline-flex items-center">
          <Link
            to="/"
            className="inline-flex items-center text-sm font-medium text-gray-700 hover:text-lime-600 transition-colors"
          >
            <FiHome className="w-4 h-4 mr-2" />
            Dashboard
          </Link>
        </li>
        {pathnames.map((value, index) => {
          const last = index === pathnames.length - 1;
          const to = `/${pathnames.slice(0, index + 1).join('/')}`;
          const breadcrumbName = getBreadcrumbName(to);

          return last ? (
            <li key={to} aria-current="page">
              <div className="flex items-center">
                <FiChevronRight className="w-4 h-4 text-gray-400" />
                <span className="ml-1 text-sm font-medium text-gray-500 md:ml-2">
                  {breadcrumbName}
                </span>
              </div>
            </li>
          ) : (
            <li key={to}>
              <div className="flex items-center">
                <FiChevronRight className="w-4 h-4 text-gray-400" />
                <Link
                  to={to}
                  className="ml-1 text-sm font-medium text-gray-700 hover:text-lime-600 md:ml-2 transition-colors"
                >
                  {breadcrumbName}
                </Link>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}