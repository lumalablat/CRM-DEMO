import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { sagIntegrationService } from '../services/sagIntegrationService';
import { cleanupService } from '../services/cleanupService';
import { toast } from 'react-hot-toast';
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  ArrowPathIcon,
  EyeIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import { FiX, FiUser, FiMessageSquare, FiFileText } from 'react-icons/fi';

export default function SagLogs() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    startDate: '',
    endDate: '',
    operation: '',
    page: 1,
    limit: 10
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10
  });
  const [cleanupStats, setCleanupStats] = useState(null);
  const [showCleanupPanel, setShowCleanupPanel] = useState(false);
  const [cleanupLoading, setCleanupLoading] = useState(false);

  // Verificar que el usuario sea admin
  useEffect(() => {
    if (!user || !user.roles || !user.roles.includes('admin')) {
      toast.error('Acceso denegado. Se requieren permisos de administrador.');
      return;
    }
    
    loadLogs();
    loadStats();
    loadCleanupStats();
  }, [user, filters]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const response = await sagIntegrationService.getLogs(filters);
      setLogs(response.data);
      
      // Actualizar información de paginación
      if (response.pagination) {
        setPagination({
          currentPage: response.pagination.page,
          totalPages: response.pagination.pages,
          totalItems: response.pagination.total,
          itemsPerPage: response.pagination.limit
        });
      }
    } catch (error) {
      toast.error('Error cargando logs de integración SAG');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await sagIntegrationService.getStats(30);
      setStats(response.data);
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    }
  };

  const handleRetry = async (logId) => {
    try {
      const response = await sagIntegrationService.retryIntegration(logId);
      if (response.success) {
        toast.success('Reintento de integración iniciado exitosamente');
        loadLogs(); // Recargar logs
      } else {
        toast.error(`Error en reintento: ${response.message}`);
      }
    } catch (error) {
      toast.error('Error reintentando integración');
      console.error('Error:', error);
    }
  };

  const handleViewDetail = async (log) => {
    try {
      console.log('🔍 Abriendo detalle del log:', log);
      // Usar directamente los datos del log en lugar de hacer una nueva petición
      setSelectedLog(log);
      setShowDetail(true);
    } catch (error) {
      toast.error('Error cargando detalle del log');
      console.error('Error:', error);
    }
  };

  const handlePageChange = (newPage) => {
    setFilters({ ...filters, page: newPage });
  };

  const handlePreviousPage = () => {
    if (pagination.currentPage > 1) {
      handlePageChange(pagination.currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (pagination.currentPage < pagination.totalPages) {
      handlePageChange(pagination.currentPage + 1);
    }
  };

  const generatePageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    const startPage = Math.max(1, pagination.currentPage - Math.floor(maxVisiblePages / 2));
    const endPage = Math.min(pagination.totalPages, startPage + maxVisiblePages - 1);

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  };

  const loadCleanupStats = async () => {
    try {
      const response = await cleanupService.getStats();
      setCleanupStats(response.data);
    } catch (error) {
      console.error('Error cargando estadísticas de limpieza:', error);
    }
  };

  const handlePerformCleanup = async () => {
    if (!confirm('¿Estás seguro de que quieres ejecutar la limpieza manual? Esto eliminará logs antiguos (más de 2 meses).')) {
      return;
    }

    try {
      setCleanupLoading(true);
      const response = await cleanupService.performCleanup();
      
      if (response.success) {
        toast.success(`Limpieza completada: ${response.data.deletedRecords} registros y ${response.data.deletedFiles} archivos eliminados`);
        loadCleanupStats();
        loadLogs(); // Recargar logs para mostrar cambios
      } else {
        toast.error('Error ejecutando limpieza: ' + response.message);
      }
    } catch (error) {
      toast.error('Error ejecutando limpieza');
      console.error('Error:', error);
    } finally {
      setCleanupLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'exitoso':
        return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
      case 'fallido':
        return <XCircleIcon className="h-5 w-5 text-red-500" />;
      case 'pendiente':
        return <ClockIcon className="h-5 w-5 text-yellow-500" />;
      default:
        return <ClockIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    switch (status) {
      case 'exitoso':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'fallido':
        return `${baseClasses} bg-red-100 text-red-800`;
      case 'pendiente':
        return `${baseClasses} bg-yellow-100 text-yellow-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    
    // Ajustar a zona horaria de Colombia (UTC-5)
    const colombiaTime = new Date(date.getTime() - (5 * 60 * 60 * 1000));
    
    return colombiaTime.toLocaleString('es-CO', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  if (!user || !user.roles || !user.roles.includes('admin')) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <XCircleIcon className="mx-auto h-12 w-12 text-red-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Acceso Denegado</h3>
          <p className="mt-1 text-sm text-gray-500">No tienes permisos para acceder a esta página.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      {/* Header */}
      <div className="mb-8 md:hidden">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-[#00312D] mb-2">Logs de Integración SAG</h1>
            <p className="text-gray-600 text-lg">Monitoreo y gestión de sincronizaciones con el sistema SAG</p>
          </div>
          <button
            onClick={() => setShowCleanupPanel(!showCleanupPanel)}
            className="bg-orange-600 text-white px-4 py-2 rounded-md hover:bg-orange-700 transition-colors text-sm"
          >
            {showCleanupPanel ? 'Ocultar' : 'Mostrar'} Panel de Limpieza
          </button>
        </div>
      </div>

      {/* Estadísticas */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ChartBarIcon className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Integraciones</dt>
                    <dd className="text-lg font-medium text-gray-900">{stats.general.total || 0}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CheckCircleIcon className="h-6 w-6 text-green-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Exitosas</dt>
                    <dd className="text-lg font-medium text-green-600">{stats.general.exitosos || 0}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <XCircleIcon className="h-6 w-6 text-red-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Fallidas</dt>
                    <dd className="text-lg font-medium text-red-600">{stats.general.fallidos || 0}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ClockIcon className="h-6 w-6 text-blue-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Tiempo Promedio</dt>
                    <dd className="text-lg font-medium text-blue-600">
                      {stats.general.tiempo_promedio ? `${Math.round(stats.general.tiempo_promedio)}ms` : '0ms'}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Panel de Limpieza */}
      {showCleanupPanel && (
        <div className="bg-white shadow rounded-lg mb-8">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Panel de Administración - Limpieza de Logs</h3>
            <p className="text-sm text-gray-500 mt-1">
              Gestión automática de logs antiguos (más de 2 meses)
            </p>
          </div>
          <div className="px-6 py-4">
            {cleanupStats ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-semibold text-sm">📊</span>
                      </div>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-blue-900">Total de Logs</p>
                      <p className="text-2xl font-bold text-blue-600">{cleanupStats.total_logs}</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-orange-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                        <span className="text-orange-600 font-semibold text-sm">🗑️</span>
                      </div>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-orange-900">Logs Antiguos</p>
                      <p className="text-2xl font-bold text-orange-600">{cleanupStats.old_logs}</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <span className="text-green-600 font-semibold text-sm">✅</span>
                      </div>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-green-900">Logs Recientes</p>
                      <p className="text-2xl font-bold text-green-600">{cleanupStats.recent_logs}</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
                <p className="text-gray-500 mt-2">Cargando estadísticas...</p>
              </div>
            )}
            
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-600">
                <p><strong>Política de retención:</strong> 2 meses (60 días)</p>
                <p><strong>Limpieza automática:</strong> Diaria a las 2:00 AM</p>
                {cleanupStats && (
                  <p><strong>Log más antiguo:</strong> {new Date(cleanupStats.oldest_log).toLocaleDateString()}</p>
                )}
              </div>
              <button
                onClick={handlePerformCleanup}
                disabled={cleanupLoading || !cleanupStats || cleanupStats.old_logs === 0}
                className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {cleanupLoading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Limpiando...
                  </div>
                ) : (
                  `Ejecutar Limpieza Manual (${cleanupStats?.old_logs || 0})`
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white shadow rounded-lg p-6 mb-8">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Filtros</h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-lime-500 focus:ring-lime-500"
            >
              <option value="">Todos</option>
              <option value="exitoso">Exitoso</option>
              <option value="fallido">Fallido</option>
              <option value="pendiente">Pendiente</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Operación</label>
            <select
              value={filters.operation}
              onChange={(e) => setFilters({ ...filters, operation: e.target.value, page: 1 })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-lime-500 focus:ring-lime-500"
            >
              <option value="">Todas</option>
              <option value="crear_cliente">Crear Cliente</option>
              <option value="editar_cliente">Editar Cliente</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Inicio</label>
            <input
              type="datetime-local"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-lime-500 focus:ring-lime-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Fin</label>
            <input
              type="datetime-local"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value, page: 1 })}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-lime-500 focus:ring-lime-500"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => setFilters({ status: '', startDate: '', endDate: '', operation: '', page: 1, limit: 10 })}
              className="w-full bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors"
            >
              Limpiar Filtros
            </button>
          </div>
        </div>
      </div>

      {/* Tabla de Logs */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <div className="px-4 py-5 sm:px-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">Historial de Integraciones</h3>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">Lista de todas las integraciones con SAG</p>
        </div>
        
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-lime-600 mx-auto"></div>
            <p className="mt-2 text-sm text-gray-500">Cargando logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12">
            <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No hay logs</h3>
            <p className="mt-1 text-sm text-gray-500">No se encontraron registros de integración con los filtros aplicados.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {logs.map((log) => (
              <li key={log.id} className="px-4 py-4 sm:px-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      {getStatusIcon(log.sag_status)}
                    </div>
                    <div className="ml-4">
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-gray-900">{log.client_name}</p>
                        <span className={getStatusBadge(log.sag_status)}>
                          {log.sag_status}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center space-x-4 text-sm text-gray-500">
                        <span>Usuario: {log.user_name}</span>
                        <span>•</span>
                        <span>{formatDate(log.timestamp)}</span>
                        {log.response_time_ms && (
                          <>
                            <span>•</span>
                            <span>{log.response_time_ms}ms</span>
                          </>
                        )}
                        {log.retry_count > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-orange-600">{log.retry_count} reintentos</span>
                          </>
                        )}
                      </div>
                      {log.sag_message && (
                        <p className="mt-1 text-sm text-gray-600 truncate max-w-md">{log.sag_message}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleViewDetail(log)}
                      className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500"
                    >
                      <EyeIcon className="h-4 w-4 mr-1" />
                      Ver Detalle
                    </button>
                    {log.sag_status === 'fallido' && (
                      <button
                        onClick={() => handleRetry(log.id)}
                        className="inline-flex items-center px-3 py-1.5 border border-transparent shadow-sm text-xs font-medium rounded-md text-white bg-lime-600 hover:bg-lime-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500"
                      >
                        <ArrowPathIcon className="h-4 w-4 mr-1" />
                        Reintentar
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Controles de Paginación */}
      {pagination.totalPages > 1 && (
        <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
          <div className="flex-1 flex justify-between sm:hidden">
            <button
              onClick={handlePreviousPage}
              disabled={pagination.currentPage === 1}
              className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Anterior
            </button>
            <button
              onClick={handleNextPage}
              disabled={pagination.currentPage === pagination.totalPages}
              className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Siguiente
            </button>
          </div>
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Mostrando{' '}
                <span className="font-medium">
                  {Math.min((pagination.currentPage - 1) * pagination.itemsPerPage + 1, pagination.totalItems)}
                </span>{' '}
                a{' '}
                <span className="font-medium">
                  {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)}
                </span>{' '}
                de{' '}
                <span className="font-medium">{pagination.totalItems}</span>{' '}
                integraciones
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                <button
                  onClick={handlePreviousPage}
                  disabled={pagination.currentPage === 1}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="sr-only">Anterior</span>
                  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
                
                {generatePageNumbers().map((pageNumber) => (
                  <button
                    key={pageNumber}
                    onClick={() => handlePageChange(pageNumber)}
                    className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                      pageNumber === pagination.currentPage
                        ? 'z-10 bg-lime-50 border-lime-500 text-lime-600'
                        : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {pageNumber}
                  </button>
                ))}
                
                <button
                  onClick={handleNextPage}
                  disabled={pagination.currentPage === pagination.totalPages}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="sr-only">Siguiente</span>
                  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Detalle */}
      {showDetail && selectedLog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                {getStatusIcon(selectedLog.sag_status)}
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Detalle de Integración SAG
                  </h2>
                  <p className="text-sm text-gray-500">
                    ID: {selectedLog.id} • {formatDate(selectedLog.timestamp)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDetail(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <FiX className="h-6 w-6" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                {/* Información General */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                    <FiUser className="h-5 w-5 mr-2 text-gray-400" />
                    Información General
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Cliente</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {selectedLog.client_name || `ID: ${selectedLog.client_id}`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Usuario</dt>
                      <dd className="mt-1 text-sm text-gray-900">{selectedLog.user_name}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Email Usuario</dt>
                      <dd className="mt-1 text-sm text-gray-900">{selectedLog.user_email}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Operación</dt>
                      <dd className="mt-1 text-sm text-gray-900 capitalize">
                        {selectedLog.operation_type?.replace('_', ' ')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Estado</dt>
                      <dd className="mt-1">
                        <span className={getStatusBadge(selectedLog.sag_status)}>
                          {selectedLog.sag_status}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Tiempo de Respuesta</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {selectedLog.response_time_ms}ms
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Reintentos</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {selectedLog.retry_count || 0}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">IP del Usuario</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {selectedLog.user_ip || 'N/A'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Archivo JSON</dt>
                      <dd className="mt-1 text-sm text-gray-900 break-all">
                        {selectedLog.json_file_path ? (
                          <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                            {selectedLog.json_file_path.split('/').pop()}
                          </span>
                        ) : 'N/A'}
                      </dd>
                    </div>
                  </div>
                </div>

                {/* Mensaje SAG */}
                {selectedLog.sag_message && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-blue-900 mb-3 flex items-center">
                      <FiMessageSquare className="h-5 w-5 mr-2" />
                      Mensaje SAG
                    </h3>
                    <p className="text-sm text-blue-800 bg-white p-3 rounded border">
                      {selectedLog.sag_message}
                    </p>
                  </div>
                )}

                {/* Detalles del Error */}
                {selectedLog.error_details && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-red-900 mb-3 flex items-center">
                      <FiX className="h-5 w-5 mr-2" />
                      Detalles del Error
                    </h3>
                    <div className="bg-white p-3 rounded border">
                      <p className="text-sm text-red-800 font-mono">
                        {selectedLog.error_details}
                      </p>
                    </div>
                  </div>
                )}

                {/* XML Enviado */}
                {selectedLog.request_xml && selectedLog.request_xml.trim() !== '' ? (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-blue-900 mb-3 flex items-center">
                      <FiFileText className="h-5 w-5 mr-2" />
                      XML Enviado a SAG
                    </h3>
                    <div className="bg-white p-4 rounded border overflow-x-auto max-h-96">
                      <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono">
                        {selectedLog.request_xml}
                      </pre>
                    </div>
                    <div className="mt-2 text-xs text-blue-600">
                      📤 Este es el XML que se envió al sistema SAG
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center">
                      <FiFileText className="h-5 w-5 mr-2" />
                      XML Enviado a SAG
                    </h3>
                    <div className="bg-white p-4 rounded border">
                      <p className="text-sm text-gray-500 italic">
                        No se generó XML porque el error ocurrió antes del envío a SAG
                      </p>
                    </div>
                  </div>
                )}

                {/* XML Respuesta */}
                {selectedLog.response_xml && selectedLog.response_xml.trim() !== '' ? (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-green-900 mb-3 flex items-center">
                      <FiFileText className="h-5 w-5 mr-2" />
                      XML Respuesta de SAG
                    </h3>
                    <div className="bg-white p-4 rounded border overflow-x-auto max-h-96">
                      <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono">
                        {selectedLog.response_xml}
                      </pre>
                    </div>
                    <div className="mt-2 text-xs text-green-600">
                      📥 Esta es la respuesta XML que devolvió el sistema SAG
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center">
                      <FiFileText className="h-5 w-5 mr-2" />
                      XML Respuesta de SAG
                    </h3>
                    <div className="bg-white p-4 rounded border">
                      <p className="text-sm text-gray-500 italic">
                        No se recibió respuesta XML de SAG
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
              <div className="text-sm text-gray-500">
                Última actualización: {formatDate(selectedLog.updated_at)}
              </div>
              <div className="flex space-x-3">
                {selectedLog.sag_status === 'fallido' && (
                  <button
                    onClick={() => {
                      setShowDetail(false);
                      handleRetry(selectedLog.id);
                    }}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-lime-600 hover:bg-lime-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500 transition-colors"
                  >
                    <ArrowPathIcon className="h-4 w-4 mr-2" />
                    Reintentar Integración
                  </button>
                )}
                <button
                  onClick={() => setShowDetail(false)}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500 transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
