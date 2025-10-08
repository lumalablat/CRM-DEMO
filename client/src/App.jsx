import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Clientes from './pages/Clientes';
import SagLogs from './pages/SagLogs';
import CotizacionesTienda from './pages/CotizacionesTienda';
import PedidosTienda from './pages/PedidosTienda';
import RecibosCajaTienda from './pages/RecibosCajaTienda';
import GestionPedidos from './pages/GestionPedidos';
import Breadcrumb from './components/Breadcrumb';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  return isAuthenticated ? children : <Navigate to="/login" />;
}

// Generic page component for placeholder pages
function GenericPage({ title, description }) {
  return (
    <div className="fade-in">
      <Breadcrumb />
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#00312D] mb-2">{title}</h1>
        <p className="text-gray-600 text-lg">{description}</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Página en desarrollo</h3>
        <p className="text-gray-500">Esta funcionalidad estará disponible próximamente</p>
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<Dashboard />} />
          <Route path="clientes" element={<Clientes />} />
          <Route path="logs" element={<SagLogs />} />
          <Route path="usuarios" element={<GenericPage title="Gestión de Usuarios" description="Administra los usuarios del sistema" />} />
          <Route path="cargos" element={<GenericPage title="Gestión de Cargos" description="Administra los cargos y posiciones" />} />
          <Route path="roles" element={<GenericPage title="Gestión de Roles" description="Administra los roles y permisos" />} />
          <Route path="productos" element={<GenericPage title="Gestión de Productos" description="Administra el catálogo de productos" />} />
          <Route path="cotizaciones-tienda" element={<CotizacionesTienda />} />
          <Route path="pedidos-tienda" element={<PedidosTienda />} />
          <Route path="recibos-caja-tienda" element={<RecibosCajaTienda />} />
          <Route path="proyectos" element={<GenericPage title="Gestión de Proyectos" description="Administra los proyectos del sistema" />} />
          <Route path="especificaciones" element={<GenericPage title="Especificaciones" description="Gestiona las especificaciones técnicas" />} />
          <Route path="cotizaciones-proyecto" element={<GenericPage title="Cotizaciones Proyecto" description="Gestiona las cotizaciones de proyectos" />} />
          <Route path="pedidos-proyecto" element={<GenericPage title="Pedidos Proyecto" description="Administra los pedidos de proyectos" />} />
          <Route path="recibos-caja-proyecto" element={<GenericPage title="Recibos Caja Proyecto" description="Gestiona los recibos de caja de proyectos" />} />
          <Route path="gestion-pedidos" element={<GestionPedidos />} />
          <Route path="marketing" element={<GenericPage title="Marketing" description="Herramientas de marketing y promoción" />} />
          <Route path="pqrs" element={<GenericPage title="PQRs" description="Gestión de peticiones, quejas y reclamos" />} />
          <Route path="instalaciones" element={<GenericPage title="Instalaciones" description="Administra las instalaciones y servicios" />} />
        </Route>
      </Routes>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
      <Toaster position="top-right" />
    </AuthProvider>
  );
}

export default App;
