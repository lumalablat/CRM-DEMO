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
    '/gestion-pedidos': 'Gestión de Pedidos',
    '/marketing': 'Marketing',
    '/pqrs': 'PQRs',
    '/instalaciones': 'Instalaciones'
  };

  const getBreadcrumbName = (pathname) => {
    return breadcrumbNameMap[pathname] || pathname.charAt(1).toUpperCase() + pathname.slice(2);
  };

  return null;
}