import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

// Mapa de títulos y subtítulos por ruta
const pageTitles = {
  '/': { title: 'Dashboard', subtitle: 'Resumen general del sistema' },
  '/clientes': { title: 'Clientes', subtitle: 'Gestión de clientes' },
  '/usuarios': { title: 'Usuarios', subtitle: 'Administra los usuarios del sistema' },
  '/cargos': { title: 'Cargos', subtitle: 'Administra los cargos y posiciones' },
  '/roles': { title: 'Roles', subtitle: 'Administra los roles y permisos' },
  '/productos': { title: 'Productos', subtitle: 'Administra el catálogo de productos' },
  '/cotizaciones-tienda': { title: 'Cotizaciones Tienda', subtitle: 'Gestión y administración de cotizaciones de tienda' },
  '/pedidos-tienda': { title: 'Pedidos Tienda', subtitle: 'Gestión y administración de pedidos de tienda' },
  '/recibos-caja-tienda': { title: 'Recibos de Caja Tienda', subtitle: 'Gestión de recibos de caja de la tienda' },
  '/proyectos': { title: 'Proyectos', subtitle: 'Gestión de proyectos' },
  '/especificaciones': { title: 'Especificaciones', subtitle: 'Gestión de especificaciones' },
  '/cotizaciones-proyecto': { title: 'Cotizaciones Proyecto', subtitle: 'Gestión de cotizaciones de proyecto' },
  '/pedidos-proyecto': { title: 'Pedidos Proyecto', subtitle: 'Gestión de pedidos de proyecto' },
  '/recibos-caja-proyecto': { title: 'Recibos Caja Proyecto', subtitle: 'Gestión de recibos de caja de proyecto' },
  '/gestion-pedidos': { title: 'Gestión de Pedidos', subtitle: 'Análisis de inventario y generación de órdenes de compra/producción' },
  '/marketing': { title: 'Marketing', subtitle: 'Gestión de marketing' },
  '/pqrs': { title: 'PQRs', subtitle: 'Gestión de peticiones, quejas y reclamos' },
  '/instalaciones': { title: 'Instalaciones', subtitle: 'Gestión de instalaciones' },
  '/logs': { title: 'Logs SAG', subtitle: 'Registro de eventos del sistema SAG' }
};

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();

  // Obtener título y subtítulo de la ruta actual
  const { title, subtitle } = pageTitles[location.pathname] || { title: '', subtitle: '' };

  // Actualizar el CSS cuando el sidebar cambia de estado
  useEffect(() => {
    if (sidebarCollapsed) {
      document.documentElement.style.setProperty('--current-sidebar-width', 'var(--sidebar-collapsed-width)');
    } else {
      document.documentElement.style.setProperty('--current-sidebar-width', 'var(--sidebar-width)');
    }
  }, [sidebarCollapsed]);

  return (
    <div className="flex h-screen bg-gray-50 overflow-x-hidden">
      {/* Sidebar */}
      <Sidebar 
        open={sidebarOpen} 
        setOpen={setSidebarOpen}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />

      {/* Main content */}
      <div className={`main-content overflow-x-hidden transition-all duration-300 ${sidebarCollapsed ? 'main-content-collapsed' : ''}`}>
        {/* Header */}
        <Header 
          sidebarOpen={sidebarOpen} 
          setSidebarOpen={setSidebarOpen}
          title={title}
          subtitle={subtitle}
        />

        {/* Page content */}
        <main className="main-body overflow-x-hidden">
          <div className="w-full px-6 max-w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}