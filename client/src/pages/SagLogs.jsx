import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { sagIntegrationService } from '../services/sagIntegrationService';
import { toast } from 'react-hot-toast';
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  ArrowPathIcon,
  EyeIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';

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
    page: 1,
    limit: 50
  });

  // Verificar que el usuario sea admin
  useEffect(() => {
    if (!user || !user.roles || !user.roles.includes('admin')) {
      toast.error('Acceso denegado. Se requieren permisos de administrador.');
      return;
    }
    
    loadLogs();
    loadStats();
  }, [user, filters]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const response = await sagIntegrationService.getLogs(filters);
      setLogs(response.data);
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
      const response = await sagIntegrationService.getLogDetail(log.id);
      setSelectedLog(response.data);
      setShowDetail(true);
    } catch (error) {
      toast.error('Error cargando detalle del log');
      console.error('Error:', error);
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
    return new Date(dateString).toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#00312D] mb-2">Logs de Integración SAG</h1>
        <p className="text-gray-600 text-lg">Monitoreo y gestión de sincronizaciones con el sistema SAG</p>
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

      {/* Filtros */}
      <div className="bg-white shadow rounded-lg p-6 mb-8">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Filtros</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
              onClick={() => setFilters({ status: '', startDate: '', endDate: '', page: 1, limit: 50 })}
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

      {/* Modal de Detalle */}
      {showDetail && selectedLog && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Detalle de Integración SAG</h3>
                <button
                  onClick={() => setShowDetail(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="sr-only">Cerrar</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="space-y-4 max-h-96 overflow-y-auto">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Información General</h4>
                  <dl className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="font-medium text-gray-500">Cliente:</dt>
                      <dd className="text-gray-900">{selectedLog.client_name}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-gray-500">Usuario:</dt>
                      <dd className="text-gray-900">{selectedLog.user_name}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-gray-500">Estado:</dt>
                      <dd>
                        <span className={getStatusBadge(selectedLog.sag_status)}>
                          {selectedLog.sag_status}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-gray-500">Tiempo de Respuesta:</dt>
                      <dd className="text-gray-900">{selectedLog.response_time_ms}ms</dd>
                    </div>
                  </dl>
                </div>

                {selectedLog.sag_message && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Mensaje SAG</h4>
                    <p className="text-sm text-gray-700">{selectedLog.sag_message}</p>
                  </div>
                )}

                {selectedLog.error_details && (
                  <div className="bg-red-50 p-4 rounded-lg">
                    <h4 className="font-medium text-red-900 mb-2">Detalles del Error</h4>
                    <p className="text-sm text-red-700">{selectedLog.error_details}</p>
                  </div>
                )}

                {selectedLog.request_xml && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">XML Enviado</h4>
                    <pre className="text-xs text-gray-700 bg-white p-2 rounded border overflow-x-auto">
                      {selectedLog.request_xml}
                    </pre>
                  </div>
                )}

                {selectedLog.response_xml && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">XML Respuesta</h4>
                    <pre className="text-xs text-gray-700 bg-white p-2 rounded border overflow-x-auto">
                      {selectedLog.response_xml}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
