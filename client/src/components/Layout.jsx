import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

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