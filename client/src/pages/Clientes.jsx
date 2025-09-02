import { useState, useEffect } from 'react';
import Breadcrumb from '../components/Breadcrumb';
import { FiPlus, FiSearch, FiEdit, FiTrash2, FiEye, FiFilter, FiUsers } from 'react-icons/fi';
import { clientService } from '../services/api';
import toast from 'react-hot-toast';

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
      console.log('API Response:', response.data); // Debug log
      
      // Check if response has the expected structure
      if (response.data && response.data.data) {
        setClientes(response.data.data);
        setPagination(response.data.pagination);
      } else if (Array.isArray(response.data)) {
        // Fallback if response is directly an array
        setClientes(response.data);
        setPagination({
          page: 1,
          limit: 20,
          total: response.data.length,
          pages: 1
        });
      } else {
        console.error('Unexpected API response structure:', response.data);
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
      toast.error('Error al cargar los clientes');
      setClientes([]);
      setPagination({
        page: 1,
        limit: 20,
        total: 0,
        pages: 0
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  // Handle search with debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchClients(1, searchTerm);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const handleDeleteClient = async (id) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este cliente?')) {
      try {
        await clientService.deleteClient(id);
        toast.success('Cliente eliminado exitosamente');
        fetchClients(pagination.page, searchTerm);
      } catch (error) {
        console.error('Error deleting client:', error);
        toast.error('Error al eliminar el cliente');
      }
    }
  };

  const getEstadoBadge = (estado) => {
    if (estado === 1) return 'bg-green-100 text-green-800';
    if (estado === 0) return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-800';
  };

  const getEstadoText = (estado) => {
    if (estado === 1) return 'Activo';
    if (estado === 0) return 'Inactivo';
    return 'Desconocido';
  };

  const getTipoClienteBadge = (tipo) => {
    const badges = {
      101: 'bg-blue-100 text-blue-800',
      102: 'bg-purple-100 text-purple-800',
      103: 'bg-yellow-100 text-yellow-800'
    };
    return badges[tipo] || 'bg-gray-100 text-gray-800';
  };

  const getTipoClienteText = (tipo) => {
    const tipos = {
      101: 'Cliente',
      102: 'Proveedor',
      103: 'VIP'
    };
    return tipos[tipo] || 'Cliente';
  };

  if (loading) {
    return (
      <div className="fade-in">
        <Breadcrumb />
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#CCDD26]"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in space-y-6">
      <Breadcrumb />
      
      {/* Page Header */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-[#CCDD26]/20 rounded-xl flex items-center justify-center">
              <FiUsers className="text-[#00312D]" size={24} />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-[#00312D] mb-1">Gestión de Clientes</h1>
              <p className="text-gray-600 text-sm lg:text-base">
                {pagination.total} clientes registrados en el sistema
              </p>
            </div>
          </div>
          <button className="bg-[#CCDD26] hover:bg-[#B8C722] text-[#00312D] px-6 py-3 rounded-xl font-semibold flex items-center justify-center space-x-2 transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105">
            <FiPlus size={18} />
            <span>Nuevo Cliente</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          <div className="relative flex-1 max-w-md w-full">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Buscar por nombre, documento o email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#CCDD26] focus:border-[#CCDD26] transition-all duration-200 text-sm"
            />
          </div>
          <div className="flex items-center space-x-3">
            <div className="text-sm text-gray-600">
              <span className="font-medium">{pagination.total}</span> clientes encontrados
            </div>
            <button className="flex items-center space-x-2 px-4 py-3 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors text-sm">
              <FiFilter size={18} />
              <span>Filtros</span>
            </button>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Cliente</th>
                <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Documento</th>
                <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Contacto</th>
                <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Ciudad</th>
                <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Estado</th>
                <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Tipo</th>
                <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {(clientes || []).map((cliente, index) => (
                <tr key={cliente.id} className="hover:bg-gray-50 transition-colors duration-200">
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900 truncate max-w-32 lg:max-w-48">
                        {cliente.nombre || 'Sin nombre'}
                      </div>
                      <div className="text-xs text-gray-500">ID: {cliente.id}</div>
                    </div>
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 font-mono">{cliente.documento || 'Sin documento'}</div>
                    <div className="text-xs text-gray-500">{cliente.tipo_documento || 'N/A'}</div>
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                    <div className="max-w-32 lg:max-w-48">
                      <div className="text-sm text-gray-900 truncate">{cliente.email || 'Sin email'}</div>
                      <div className="text-sm text-gray-500 truncate">{cliente.telefono_principal || 'Sin teléfono'}</div>
                    </div>
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{cliente.ciudad || 'Sin ciudad'}</div>
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getEstadoBadge(cliente.estado)}`}>
                      {getEstadoText(cliente.estado)}
                    </span>
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getTipoClienteBadge(cliente.tipo_cliente)}`}>
                      {getTipoClienteText(cliente.tipo_cliente)}
                    </span>
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-2">
                      <button className="p-2 text-gray-400 hover:text-[#00312D] hover:bg-gray-100 rounded-lg transition-all duration-200" title="Ver detalles">
                        <FiEye size={16} />
                      </button>
                      <button className="p-2 text-gray-400 hover:text-[#CCDD26] hover:bg-gray-100 rounded-lg transition-all duration-200" title="Editar">
                        <FiEdit size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteClient(cliente.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200" 
                        title="Eliminar"
                      >
                        <FiTrash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-gray-700">
              Mostrando página <span className="font-medium">{pagination.page}</span> de <span className="font-medium">{pagination.pages}</span>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => fetchClients(pagination.page - 1, searchTerm)}
                disabled={pagination.page <= 1}
                className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                ← Anterior
              </button>
              <button
                onClick={() => fetchClients(pagination.page + 1, searchTerm)}
                disabled={pagination.page >= pagination.pages}
                className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Siguiente →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {(clientes || []).length === 0 && !loading && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FiSearch className="text-gray-400" size={24} />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No se encontraron clientes</h3>
          <p className="text-gray-500">Intenta ajustar los filtros de búsqueda o crear un nuevo cliente</p>
        </div>
      )}
    </div>
  );
}
