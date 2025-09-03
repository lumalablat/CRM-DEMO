import { useState, useEffect } from 'react';
import Breadcrumb from '../components/Breadcrumb';
import { FiPlus, FiSearch, FiEdit, FiTrash2, FiEye, FiFilter, FiUsers, FiDownload, FiMoreVertical } from 'react-icons/fi';
import { clientService } from '../services/api';

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  });

  // Fetch clients from database
  const fetchClients = async (page = 1, search = '') => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 20,
        search
      };
      
      const response = await clientService.getClients(params);
      console.log('API Response:', response.data);
      
      if (response.data && response.data.data) {
        console.log('Clientes recibidos:', response.data.data);
        console.log('Primer cliente:', response.data.data[0]);
        setClientes(response.data.data);
        setPagination(response.data.pagination || {
          page: 1,
          limit: 20,
          total: response.data.data.length,
          pages: 1
        });
      } else {
        setClientes([]);
        setPagination({
          page: 1,
          limit: 20,
          total: 0,
          pages: 0
        });
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
      setClientes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchClients(1, searchTerm);
  };

  const handlePageChange = (newPage) => {
    fetchClients(newPage, searchTerm);
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este cliente?')) {
      try {
        await clientService.deleteClient(id);
        alert('Cliente eliminado exitosamente');
        fetchClients(pagination.page, searchTerm);
      } catch (error) {
        console.error('Error deleting client:', error);
        alert('Error al eliminar el cliente');
      }
    }
  };

  const getEstadoBadge = (estado) => {
    if (!estado) return 'badge-info';
    const badges = {
      'activo': 'badge-success',
      'inactivo': 'badge-error',
      'pendiente': 'badge-warning'
    };
    return badges[String(estado).toLowerCase()] || 'badge-info';
  };

  const getTipoClienteBadge = (tipo) => {
    if (!tipo) return 'badge-info';
    const badges = {
      'empresa': 'badge-info',
      'persona': 'badge-success',
      'gobierno': 'badge-warning'
    };
    return badges[String(tipo).toLowerCase()] || 'badge-info';
  };

  // Calculate stats with safe data handling
  const stats = {
    total: pagination.total || 0,
    activos: clientes.filter(c => c && c.estado && String(c.estado).toLowerCase() === 'activo').length,
    empresas: clientes.filter(c => c && c.tipo_cliente && String(c.tipo_cliente).toLowerCase() === 'empresa').length,
    personas: clientes.filter(c => c && c.tipo_cliente && String(c.tipo_cliente).toLowerCase() === 'persona').length
  };

  return (
    <div className="animate-fade-in">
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
                <p className="text-sm font-medium text-gray-600">Total Clientes</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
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
                <p className="text-sm font-medium text-gray-600">Activos</p>
                <p className="text-2xl font-bold text-gray-900">{stats.activos}</p>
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
                <p className="text-sm font-medium text-gray-600">Empresas</p>
                <p className="text-2xl font-bold text-gray-900">{stats.empresas}</p>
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
                <p className="text-sm font-medium text-gray-600">Personas</p>
                <p className="text-2xl font-bold text-gray-900">{stats.personas}</p>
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
                  placeholder="Buscar clientes por nombre, email o teléfono..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-modern pl-12"
                />
              </div>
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
        
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-lime-400"></div>
              <span className="ml-3 text-gray-600">Cargando clientes...</span>
            </div>
          ) : clientes.length === 0 ? (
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
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Contacto</th>
                  <th>Tipo</th>
                  <th>Estado</th>
                  <th>Fecha Creación</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clientes.filter(c => c && c.id).map((cliente) => (
                  <tr key={cliente.id}>
                    <td>
                      <div className="flex items-center">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-500 rounded-lg flex items-center justify-center">
                          <span className="text-white font-semibold text-sm">
                            {cliente.nombre?.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {cliente.nombre}
                          </div>
                          <div className="text-sm text-gray-500">
                            ID: {cliente.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="text-sm text-gray-900">{cliente.email}</div>
                      <div className="text-sm text-gray-500">{cliente.telefono}</div>
                    </td>
                    <td>
                      <span className={`badge-modern ${getTipoClienteBadge(cliente.tipo_cliente)}`}>
                        {cliente.tipo_cliente || 'No especificado'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge-modern ${getEstadoBadge(cliente.estado)}`}>
                        {cliente.estado || 'No especificado'}
                      </span>
                    </td>
                    <td className="text-sm text-gray-500">
                      {cliente.fecha_creacion ? new Date(cliente.fecha_creacion).toLocaleDateString() : '-'}
                    </td>
                    <td>
                      <div className="flex items-center space-x-2">
                        <button
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200"
                          title="Ver cliente"
                        >
                          <FiEye className="h-4 w-4" />
                        </button>
                        <button
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                          title="Editar cliente"
                        >
                          <FiEdit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(cliente.id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          title="Eliminar cliente"
                        >
                          <FiTrash2 className="h-4 w-4" />
                        </button>
                        <button
                          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-all duration-200"
                          title="Más opciones"
                        >
                          <FiMoreVertical className="h-4 w-4" />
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