import { useState, useEffect } from 'react';
import Breadcrumb from '../components/Breadcrumb';
import Pagination from '../components/Pagination';
import { FiPlus, FiSearch, FiEdit, FiTrash2, FiEye, FiFilter, FiUsers, FiDownload, FiMoreVertical, FiX } from 'react-icons/fi';
import { clientService } from '../services/api';

// Componente para números animados
const AnimatedNumber = ({ value, isSearchActive }) => {
  return (
    <p className={`text-2xl font-bold transition-all duration-300 ${
      isSearchActive ? 'text-lime-600 scale-105' : 'text-gray-900'
    }`}>
      {value}
    </p>
  );
};

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });
  const [stats, setStats] = useState({
    total: 0,
    activos: 0,
    empresas: 0,
    personas: 0
  });

  // Función de normalización para búsqueda insensible a mayúsculas y acentos
  const normalizeText = (text) => {
    if (!text) return '';
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // Eliminar acentos
      .trim();
  };

  // Función para filtrar clientes localmente
  const filterClients = (clients, searchTerm) => {
    if (!searchTerm.trim()) return clients;
    
    const normalizedSearch = normalizeText(searchTerm);
    
    return clients.filter(client => {
      const fields = [
        client.nombre,
        client.documento,
        client.email,
        client.telefono_principal,
        client.ciudad_nombre,
        client.direccion,
        client.naturaleza,
        client.estado === 1 ? 'activo' : 'inactivo',
        client.estado === 1 ? 'active' : 'inactive'
      ];
      
      return fields.some(field => 
        normalizeText(String(field || '')).includes(normalizedSearch)
      );
    });
  };

  // Función para calcular estadísticas dinámicas
  const calculateStats = (clients) => {
    return {
      total: clients.length,
      activos: clients.filter(c => c && c.estado === 1).length,
      empresas: clients.filter(c => c && c.naturaleza && 
        normalizeText(c.naturaleza) === 'juridica' && c.estado === 1).length,
      personas: clients.filter(c => c && c.naturaleza && 
        normalizeText(c.naturaleza) === 'natural' && c.estado === 1).length
    };
  };

  // Fetch clients from database
  const fetchClients = async (loadAll = true) => {
    try {
      setLoading(true);
      const params = {
        page: 1,
        limit: loadAll ? 10000 : 20, // Cargar todos los clientes para búsqueda local
        search: ''
      };
      
      const response = await clientService.getClients(params);
      
      if (response.data && response.data.data) {
        const clientsData = response.data.data;
        setAllClientes(clientsData);
        setClientes(clientsData);
        
        setPagination(response.data.pagination || {
          page: 1,
          limit: 10,
          total: clientsData.length,
          pages: Math.ceil(clientsData.length / 10)
        });
        
        const statsData = response.data.stats || calculateStats(clientsData);
        setStats(statsData);
        setOriginalStats(statsData);
      } else {
        setAllClientes([]);
        setClientes([]);
        setPagination({
          page: 1,
          limit: 10,
          total: 0,
          pages: 0
        });
        const emptyStats = { total: 0, activos: 0, empresas: 0, personas: 0 };
        setStats(emptyStats);
        setOriginalStats(emptyStats);
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
      setAllClientes([]);
      setClientes([]);
      const emptyStats = { total: 0, activos: 0, empresas: 0, personas: 0 };
      setStats(emptyStats);
      setOriginalStats(emptyStats);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  // Debounce effect para optimizar la búsqueda
  useEffect(() => {
    if (searchTerm !== debouncedSearchTerm) {
      setIsSearching(true);
    }
    
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setIsSearching(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, debouncedSearchTerm]);

  // Filtrar clientes y calcular estadísticas en tiempo real
  const filteredClients = useMemo(() => {
    if (!debouncedSearchTerm.trim()) {
      return allClientes;
    }
    return filterClients(allClientes, debouncedSearchTerm);
  }, [allClientes, debouncedSearchTerm]);

  // Calcular estadísticas dinámicas
  const dynamicStats = useMemo(() => {
    return calculateStats(filteredClients);
  }, [filteredClients]);

  // Actualizar estadísticas cuando cambian los clientes filtrados
  useEffect(() => {
    if (debouncedSearchTerm.trim()) {
      setStats(dynamicStats);
    } else {
      setStats(originalStats);
    }
  }, [dynamicStats, originalStats, debouncedSearchTerm]);

  // Resetear página a 1 cuando cambia la búsqueda
  useEffect(() => {
    setPagination(prev => ({ ...prev, page: 1 }));
  }, [debouncedSearchTerm]);

  // Calcular clientes paginados
  const paginatedClients = useMemo(() => {
    const startIndex = (pagination.page - 1) * pagination.limit;
    const endIndex = startIndex + pagination.limit;
    return filteredClients.slice(startIndex, endIndex);
  }, [filteredClients, pagination.page, pagination.limit]);

  // Actualizar paginación cuando cambian los clientes filtrados
  useEffect(() => {
    setPagination(prev => ({
      ...prev,
      total: filteredClients.length,
      pages: Math.ceil(filteredClients.length / prev.limit)
    }));
  }, [filteredClients]);

  const handleSearch = (e) => {
    e.preventDefault();
    // La búsqueda se maneja automáticamente por los hooks useMemo y useEffect
  };

  const handleClearSearch = useCallback(() => {
    setSearchTerm('');
    setDebouncedSearchTerm('');
    setIsSearching(false);
  }, []);

  const handlePageChange = (newPage) => {
    // Actualizar página y resetear a página 1 si está fuera de rango
    const maxPages = Math.ceil(filteredClients.length / pagination.limit);
    const validPage = Math.max(1, Math.min(newPage, maxPages));
    setPagination(prev => ({ ...prev, page: validPage }));
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este cliente?')) {
      try {
        await clientService.deleteClient(id);
        alert('Cliente eliminado exitosamente');
        fetchClients(); // Recargar todos los clientes
      } catch (error) {
        console.error('Error deleting client:', error);
        alert('Error al eliminar el cliente');
      }
    }
  };

  const getEstadoBadge = (estado) => {
    if (estado === 1) return 'badge-success';
    if (estado === 0) return 'badge-error';
    return 'badge-info';
  };

  // Stats now come from the server, no need to calculate locally

  return (
    <div className="animate-fade-in max-w-full overflow-x-hidden">
      <Breadcrumb />
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Gestión de Clientes
          </h1>
          <p className="text-gray-600">
            Administra y visualiza todos los clientes del sistema
          </p>
          </div>
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <button className="btn btn-outline btn-sm">
            <FiDownload className="h-4 w-4 mr-2" />
            Exportar
          </button>
          <button className="btn btn-primary">
            <FiPlus className="h-4 w-4 mr-2" />
            Nuevo Cliente
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card-modern">
          <div className="card-body-modern">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <FiUsers className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Total Clientes
                  {searchTerm && (
                    <span className="ml-1 text-xs text-lime-600 font-normal">
                      (filtrado)
                    </span>
                  )}
                </p>
                <AnimatedNumber value={stats.total} isSearchActive={!!searchTerm} />
              </div>
            </div>
          </div>
        </div>

        <div className="card-modern">
          <div className="card-body-modern">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <FiUsers className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Activos
                  {searchTerm && (
                    <span className="ml-1 text-xs text-lime-600 font-normal">
                      (filtrado)
                    </span>
                  )}
                </p>
                <AnimatedNumber value={stats.activos} isSearchActive={!!searchTerm} />
              </div>
            </div>
          </div>
        </div>

        <div className="card-modern">
          <div className="card-body-modern">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <FiUsers className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Empresas
                  {searchTerm && (
                    <span className="ml-1 text-xs text-lime-600 font-normal">
                      (filtrado)
                    </span>
                  )}
                </p>
                <AnimatedNumber value={stats.empresas} isSearchActive={!!searchTerm} />
              </div>
            </div>
          </div>
        </div>

        <div className="card-modern">
          <div className="card-body-modern">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <FiUsers className="h-6 w-6 text-orange-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Personas
                  {searchTerm && (
                    <span className="ml-1 text-xs text-lime-600 font-normal">
                      (filtrado)
                    </span>
                  )}
                </p>
                <AnimatedNumber value={stats.personas} isSearchActive={!!searchTerm} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="card-modern mb-6">
        <div className="card-body-modern">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
                  placeholder="Buscar por nombre, email, teléfono, ciudad, naturaleza..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-modern pl-12 pr-10"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    title="Limpiar búsqueda"
                  >
                    <FiX className="h-4 w-4" />
                  </button>
                )}
              </div>
              {/* Indicador de resultados */}
              {searchTerm && (
                <div className="mt-2 text-sm text-gray-600">
                  {isSearching ? (
                    <span className="flex items-center">
                      <div className="animate-spin rounded-full h-3 w-3 border-b border-lime-500 mr-2"></div>
                      Buscando...
                    </span>
                  ) : (
                    <span>
                      {filteredClients.length} resultado{filteredClients.length !== 1 ? 's' : ''} encontrado{filteredClients.length !== 1 ? 's' : ''}
                      {searchTerm && ` para "${searchTerm}"`}
                    </span>
                  )}
                </div>
              )}
              {/* Mensaje de ayuda */}
              {!searchTerm && (
                <div className="mt-2 text-xs text-gray-500">
                  💡 Búsqueda inteligente: ignora mayúsculas y acentos. Busca en todos los campos.
                </div>
              )}
          </div>
            <div className="flex space-x-3">
              <button
                type="button"
                className="btn btn-outline btn-sm"
              >
                <FiFilter className="h-4 w-4 mr-2" />
                Filtros
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
              >
                Buscar
          </button>
            </div>
          </form>
        </div>
      </div>

      {/* Clients Table */}
      <div className="card-modern">
        <div className="card-header-modern">
          <h3 className="text-lg font-semibold text-gray-900">
            Lista de Clientes
          </h3>
        </div>
        
        <div className="w-full" style={{overflowX: 'visible'}}>
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-lime-400"></div>
              <span className="ml-3 text-gray-600">Cargando clientes...</span>
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="text-center py-12">
              <FiUsers className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No hay clientes</h3>
              <p className="mt-1 text-sm text-gray-500">
                Comienza creando un nuevo cliente.
              </p>
              <div className="mt-6">
                <button className="btn btn-primary">
                  <FiPlus className="h-4 w-4 mr-2" />
                  Nuevo Cliente
                </button>
              </div>
            </div>
          ) : (
            <table className="table-modern w-full" style={{tableLayout: 'fixed', minWidth: '100%'}}>
                        <thead>
            <tr>
              <th style={{width: '18%'}}>Cliente</th>
              <th style={{width: '13%'}}>Correo</th>
              <th style={{width: '10%'}}>Ciudad</th>
              <th style={{width: '8%'}}>Naturaleza</th>
              <th style={{width: '10%'}}>Teléfono</th>
              <th style={{width: '7%'}}>Estado</th>
              <th style={{width: '8%'}}>Fecha</th>
              <th style={{width: '26%'}}>Acciones</th>
              </tr>
            </thead>
              <tbody>
                {paginatedClients.filter(c => c && c.id).map((cliente) => (
                  <tr key={cliente.id}>
                    <td style={{width: '18%'}}>
                      <div className="flex items-center">
                        <div className="w-7 h-7 min-w-[1.75rem] bg-gradient-to-br from-blue-400 to-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                          <span className="text-white font-semibold text-xs">
                            {cliente.nombre?.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="ml-2 min-w-0 flex-1">
                          <div className="text-sm font-medium text-gray-900 truncate">
                            {cliente.nombre}
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            ID: {cliente.id}
                          </div>
                        </div>
                    </div>
                  </td>
                    <td style={{width: '13%'}}>
                      <div className="text-sm text-gray-900 truncate">{cliente.email || '-'}</div>
                    </td>
                    <td style={{width: '10%'}}>
                      <div className="text-sm text-gray-900 truncate">{cliente.ciudad_nombre || '-'}</div>
                  </td>
                    <td style={{width: '8%'}}>
                      <div className="text-sm text-gray-900 truncate">{cliente.naturaleza || '-'}</div>
                  </td>
                    <td style={{width: '10%'}}>
                      <div className="text-sm text-gray-900 truncate">{cliente.telefono_principal || '-'}</div>
                  </td>
                    <td style={{width: '7%'}}>
                      <span className={`badge-modern text-xs ${getEstadoBadge(cliente.estado)}`}>
                        {cliente.estado === 1 ? 'Activo' : cliente.estado === 0 ? 'Inactivo' : 'No esp.'}
                    </span>
                  </td>
                    <td style={{width: '8%'}}>
                      <div className="text-xs text-gray-500">
                        {cliente.created_at ? new Date(cliente.created_at).toLocaleDateString('es-ES', {day: '2-digit', month: '2-digit', year: '2-digit'}) : '-'}
                      </div>
                  </td>
                    <td style={{width: '26%'}}>
                      <div className="flex items-center justify-start space-x-2">
                        <button
                          className="px-2 py-1 text-xs bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-md transition-all duration-200 flex items-center space-x-1"
                          title="Ver"
                        >
                          <FiEye className="h-3 w-3" />
                          <span>Ver</span>
                      </button>
                        <button
                          className="px-2 py-1 text-xs bg-green-100 text-green-700 hover:bg-green-200 rounded-md transition-all duration-200 flex items-center space-x-1"
                          title="Editar"
                        >
                          <FiEdit className="h-3 w-3" />
                          <span>Editar</span>
                      </button>
                      <button 
                          onClick={() => handleDelete(cliente.id)}
                          className="px-2 py-1 text-xs bg-red-100 text-red-700 hover:bg-red-200 rounded-md transition-all duration-200 flex items-center space-x-1"
                        title="Eliminar"
                      >
                          <FiTrash2 className="h-3 w-3" />
                          <span>Eliminar</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
          <div className="card-footer-modern">
            <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700">
                Mostrando {((pagination.page - 1) * pagination.limit) + 1} a {Math.min(pagination.page * pagination.limit, pagination.total)} de {pagination.total} resultados
          </div>
              <div className="flex items-center space-x-2">
            <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="btn btn-outline btn-sm disabled:opacity-50"
            >
              Anterior
            </button>
                <span className="px-3 py-1 text-sm text-gray-700">
                  Página {pagination.page} de {pagination.pages}
                </span>
            <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.pages}
                  className="btn btn-outline btn-sm disabled:opacity-50"
            >
              Siguiente
            </button>
          </div>
        </div>
          </div>
        )}
        </div>
    </div>
  );
}