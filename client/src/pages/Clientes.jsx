import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Breadcrumb from '../components/Breadcrumb';
import Pagination from '../components/Pagination';
import AdvancedFilters from '../components/AdvancedFilters';
import EditClientModal from '../components/EditClientModal';
import NewClientModal from '../components/NewClientModal';
import PhoneDisplay from '../components/PhoneDisplay';
import { FiPlus, FiSearch, FiEdit, FiFilter, FiUsers, FiDownload, FiX, FiSend, FiFileText, FiTrash2 } from 'react-icons/fi';
import { demoClientService } from '../services/demoApiService';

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
  
  // Estados para filtros avanzados
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    ciudad: '',
    naturaleza: '',
    dateFrom: '',
    dateTo: ''
  });
  const [isExporting, setIsExporting] = useState(false);
  const [sendingToSAG, setSendingToSAG] = useState(null); // Para trackear qué cliente se está enviando
  const [deletingClient, setDeletingClient] = useState(null); // Para trackear qué cliente se está eliminando
  const [clientCanDelete, setClientCanDelete] = useState({}); // Para almacenar qué clientes pueden ser eliminados
  
  // Estados para tooltip
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipText, setTooltipText] = useState('');
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);
  
  // Estado para controlar cuando mostrar indicadores como "filtrado"
  const [hasActiveSearch, setHasActiveSearch] = useState(false);
  
  // Estados para modal de edición
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingClientId, setEditingClientId] = useState(null);

  // Estados para el modal de nuevo cliente
  const [showNewModal, setShowNewModal] = useState(false);

  // Fetch clients from database with server-side pagination
  const fetchClients = async (page = 1, search = '', filters = advancedFilters) => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        search: search.trim(),
        // Incluir filtros avanzados
        ...Object.fromEntries(
          Object.entries(filters).filter(([key, value]) => value && value.trim())
        )
      };
      
      const response = await demoClientService.getClients(params);
      
      if (response.data && response.data.data) {
        setClientes(response.data.data);
        setPagination(response.data.pagination || {
          page: 1,
          limit: 10,
          total: 0,
          pages: 0
        });
        setStats(response.data.stats || {
          total: 0,
          activos: 0,
          empresas: 0,
          personas: 0
        });
      } else {
        setClientes([]);
        setPagination({
          page: 1,
          limit: 10,
          total: 0,
          pages: 0
        });
        setStats({
          total: 0,
          activos: 0,
          empresas: 0,
          personas: 0
        });
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
      setClientes([]);
    } finally {
      setLoading(false);
      setIsSearching(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  // Verificar qué clientes pueden ser eliminados cuando se cargan los datos
  useEffect(() => {
    if (clientes.length > 0) {
      clientes.forEach(cliente => {
        if (cliente.id && clientCanDelete[cliente.id] === undefined) {
          checkCanDeleteClient(cliente.id);
        }
      });
    }
  }, [clientes]);

  const handleSearch = (e) => {
    e.preventDefault();
    setIsSearching(true);
    setHasActiveSearch(searchTerm.trim() !== '' || getActiveFiltersCount() > 0);
    fetchClients(1, searchTerm, advancedFilters); // Reset to page 1 when searching
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setIsSearching(false);
    setHasActiveSearch(false);
    fetchClients(1, '', advancedFilters); // Reset to page 1 and clear search
  };

  const handlePageChange = (newPage) => {
    fetchClients(newPage, searchTerm, advancedFilters);
  };

  // Funciones para filtros avanzados
  const handleAdvancedFiltersChange = (newFilters) => {
    setAdvancedFilters(newFilters);
    setIsSearching(true);
    setHasActiveSearch(searchTerm.trim() !== '' || Object.values(newFilters).filter(value => value && value.trim()).length > 0);
    fetchClients(1, searchTerm, newFilters); // Reset to page 1 when applying filters
  };

  const handleClearAdvancedFilters = () => {
    const clearedFilters = {
      ciudad: '',
      naturaleza: '',
      dateFrom: '',
      dateTo: ''
    };
    setAdvancedFilters(clearedFilters);
    setHasActiveSearch(searchTerm.trim() !== '');
    fetchClients(1, searchTerm, clearedFilters);
  };

  const getActiveFiltersCount = () => {
    return Object.values(advancedFilters).filter(value => value && value.trim()).length;
  };


  // Funciones para modal de edición
  const handleEdit = (clientId) => {
    setEditingClientId(clientId);
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setEditingClientId(null);
  };

  const handleClientUpdated = () => {
    // Refresh current page after client update
    fetchClients(pagination.page, searchTerm, advancedFilters);
  };

  // Funciones para el modal de nuevo cliente
  const handleNewClient = () => {
    setShowNewModal(true);
  };

  const handleCloseNewModal = () => {
    setShowNewModal(false);
  };

  const handleClientCreated = () => {
    fetchClients(1, searchTerm, advancedFilters); // Ir a la primera página para ver el nuevo cliente
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  // Función para enviar cliente a SAG
  const handleSendToSAG = async (clientId) => {
    try {
      const confirmed = window.confirm('¿Estás seguro de que deseas enviar este cliente a SAG?');
      if (!confirmed) return;

      // Iniciar estado de carga
      setSendingToSAG(clientId);

      const response = await demoClientService.sendClientToSAG(clientId);
      
      if (response.data.success) {
        alert('Cliente enviado exitosamente a SAG');
        // Recargar la lista de clientes para actualizar el estado
        fetchClients(pagination.page, searchTerm, advancedFilters);
      } else {
        alert('Error al enviar cliente a SAG: ' + response.data.message);
      }
    } catch (error) {
      console.error('Error enviando cliente a SAG:', error);
      alert('Error al enviar cliente a SAG: ' + (error.response?.data?.message || error.message));
    } finally {
      // Finalizar estado de carga
      setSendingToSAG(null);
    }
  };

  // Función para verificar si un cliente puede ser eliminado
  const checkCanDeleteClient = async (clientId) => {
    try {
      const response = await demoClientService.canDeleteClient(clientId);
      if (response.data.success) {
        setClientCanDelete(prev => ({
          ...prev,
          [clientId]: response.data.canDelete
        }));
      }
    } catch (error) {
      console.error('Error verificando si se puede eliminar cliente:', error);
      setClientCanDelete(prev => ({
        ...prev,
        [clientId]: false
      }));
    }
  };

  // Función para manejar el tooltip
  const handleTooltipShow = (text, buttonElement) => {
    if (buttonElement) {
      const rect = buttonElement.getBoundingClientRect();
      setTooltipPos({
        top: rect.top - 40, // 40px arriba del botón
        left: rect.left + rect.width / 2, // centrado
      });
    }
    setTooltipText(text);
    setShowTooltip(true);
  };

  const handleTooltipHide = () => {
    setShowTooltip(false);
  };

  // Función para eliminar cliente
  const handleDeleteClient = async (clientId) => {
    try {
      const confirmed = window.confirm('¿Estás seguro de que deseas eliminar este cliente? Esta acción no se puede deshacer.');
      if (!confirmed) return;

      // Iniciar estado de carga
      setDeletingClient(clientId);

      const response = await demoClientService.deleteClient(clientId);
      
      if (response.data.success) {
        alert('Cliente eliminado exitosamente');
        // Recargar la lista de clientes (esto también actualiza las estadísticas)
        fetchClients(pagination.page, searchTerm, advancedFilters);
      } else {
        alert('Error al eliminar cliente: ' + response.data.message);
      }
    } catch (error) {
      console.error('Error eliminando cliente:', error);
      const errorMessage = error.response?.data?.message || error.message;
      alert('Error al eliminar cliente: ' + errorMessage);
    } finally {
      // Finalizar estado de carga
      setDeletingClient(null);
    }
  };

  // Función para ver el PDF del RUT
  const handleViewRUT = (rutPath) => {
    if (rutPath) {
      // La ruta ya incluye /uploads/, solo necesitamos agregar la URL base del servidor
      const fullPath = `http://localhost:3000${rutPath}`;
      console.log('🔍 Abriendo PDF:', fullPath);
      
      // Crear un enlace temporal para descargar/abrir el PDF
      const link = document.createElement('a');
      link.href = fullPath;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      alert('No hay un archivo RUT adjunto para este cliente.');
    }
  };

  // Función de exportación
  const handleExport = async () => {
    try {
      setIsExporting(true);
      
      // Confirmar si hay muchos registros
      if (pagination.total > 1000) {
        const confirmed = window.confirm(
          `Se exportarán ${pagination.total} registros. Esto puede tomar varios minutos. ¿Desea continuar?`
        );
        if (!confirmed) {
          setIsExporting(false);
          return;
        }
      }

      const params = {
        search: searchTerm.trim(),
        ...Object.fromEntries(
          Object.entries(advancedFilters).filter(([key, value]) => value && value.trim())
        )
      };

      const response = await demoClientService.exportClients(params);
      
      // Crear blob y descargar archivo
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Clientes_Luma_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      alert('Archivo exportado exitosamente');
    } catch (error) {
      console.error('Error exporting clients:', error);
      alert('Error al exportar clientes: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsExporting(false);
    }
  };

  const getEstadoBadge = (estado) => {
    if (estado === 1) {
      return <span className="badge badge-success">Activo</span>;
    } else {
      return <span className="badge badge-error">Inactivo</span>;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit'
    });
  };

  return (
    <div className="max-w-full overflow-x-hidden">
      <div className="mb-8">
        <Breadcrumb 
          items={[
            { label: 'Inicio', href: '/' },
            { label: 'Clientes', href: '/clientes' }
          ]} 
        />
        
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mt-4">
          <div className="md:hidden">
            <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
            <p className="text-gray-600 mt-1">Gestiona todos los clientes de tu sistema</p>
          </div>
          
                   <div className="mt-4 sm:mt-0 flex space-x-3">
           <button 
             onClick={handleExport}
             disabled={isExporting || clientes.length === 0}
             className="btn btn-outline btn-sm"
           >
             {isExporting ? (
               <>
                 <div className="animate-spin rounded-full h-4 w-4 border-b border-current mr-2"></div>
                 Exportando...
               </>
             ) : (
               <>
                 <FiDownload className="h-4 w-4 mr-2" />
                 Exportar Excel
               </>
             )}
           </button>
           <button 
             onClick={handleNewClient}
             className="btn btn-primary"
           >
             <FiPlus className="h-4 w-4 mr-2" />
             Nuevo Cliente
           </button>
         </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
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
                  {hasActiveSearch && (
                    <span className="ml-1 text-xs text-lime-600 font-normal">
                      (filtrado)
                    </span>
                  )}
                </p>
                <AnimatedNumber value={stats.total} isSearchActive={hasActiveSearch} />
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
                  {hasActiveSearch && (
                    <span className="ml-1 text-xs text-lime-600 font-normal">
                      (filtrado)
                    </span>
                  )}
                </p>
                <AnimatedNumber value={stats.empresas} isSearchActive={hasActiveSearch} />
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
                  {hasActiveSearch && (
                    <span className="ml-1 text-xs text-lime-600 font-normal">
                      (filtrado)
                    </span>
                  )}
                </p>
                <AnimatedNumber value={stats.personas} isSearchActive={hasActiveSearch} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Advanced Filters */}
      <AdvancedFilters
        filters={advancedFilters}
        onFiltersChange={handleAdvancedFiltersChange}
        isVisible={showAdvancedFilters}
        onToggle={() => setShowAdvancedFilters(!showAdvancedFilters)}
        onClear={handleClearAdvancedFilters}
        activeFiltersCount={getActiveFiltersCount()}
      />

      {/* Search and Filters */}
      <div className="card-modern mb-6">
        <div className="card-body-modern">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type="text"
                  placeholder="Buscar clientes por nombre, email, teléfono, ciudad, documento..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-modern pl-12"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <FiX className="h-5 w-5" />
                  </button>
                )}
              </div>
              
              {/* Search result indicator */}
              {(searchTerm || getActiveFiltersCount() > 0) && (
                <div className="mt-2 text-sm text-gray-600">
                  {isSearching ? (
                    <span className="flex items-center">
                      <div className="animate-spin rounded-full h-3 w-3 border-b border-lime-500 mr-2"></div>
                      Buscando...
                    </span>
                  ) : (
                    <span>
                      {pagination.total} resultado{pagination.total !== 1 ? 's' : ''} encontrado{pagination.total !== 1 ? 's' : ''}
                      {searchTerm && ` para "${searchTerm}"`}
                      {getActiveFiltersCount() > 0 && (
                        <span className="ml-2 text-xs text-blue-600">
                          📋 {getActiveFiltersCount()} filtro{getActiveFiltersCount() !== 1 ? 's' : ''} aplicado{getActiveFiltersCount() !== 1 ? 's' : ''}
                        </span>
                      )}
                      <span className="ml-2 text-xs text-lime-600">
                        ✨ Búsqueda inteligente: ignora mayúsculas y acentos
                      </span>
                    </span>
                  )}
                </div>
              )}
                       </div>
             <div className="flex space-x-3">
               <button
                 type="submit"
                 className="btn btn-primary btn-sm"
                 disabled={isSearching}
               >
                 <FiSearch className="h-4 w-4 mr-2" />
                 Buscar
               </button>
             </div>
          </form>
        </div>
      </div>

      {/* Table */}
      <div className="card-modern">
        <div className="w-full">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b border-lime-500"></div>
              <span className="ml-3 text-gray-600">Cargando clientes...</span>
            </div>
          ) : clientes.length === 0 ? (
            <div className="text-center py-12">
              <FiUsers className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No hay clientes</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm ? 'No se encontraron clientes con esos criterios' : 'Comienza agregando tu primer cliente'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto" style={{overflowY: 'visible', overflow: 'visible'}}>
              <table className="table-modern w-full" style={{tableLayout: 'auto', minWidth: '800px'}}>
                             <thead>
                 <tr>
                   <th style={{width: '18%'}}>Cliente</th>
                   <th style={{width: '18%', minWidth: '120px'}}>Acciones</th>
                   <th style={{width: '15%'}}>Teléfono</th>
                   <th style={{width: '17%'}}>Correo</th>
                   <th style={{width: '12%'}}>Ciudad</th>
                   <th style={{width: '8%'}}>Naturaleza</th>
                   <th style={{width: '8%'}}>Fecha</th>
                 </tr>
               </thead>
              <tbody>
                {clientes.filter(c => c && c.id).map((cliente) => (
                  <tr key={cliente.id}>
                    <td style={{width: '18%'}}>
                      <div className="flex items-start">
                        <div className="w-7 h-7 min-w-[1.75rem] bg-gray-200 rounded-full flex items-center justify-center text-xs font-medium text-gray-700 mt-0.5">
                          {cliente.nombre ? cliente.nombre.charAt(0).toUpperCase() : 'N'}
                        </div>
                        <div className="ml-3 min-w-0 flex-1">
                          <div className="text-sm font-medium text-gray-900 client-name-cell">
                            {cliente.nombre || 'Sin nombre'}
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            ID: {cliente.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{width: '18%', minWidth: '120px'}}>
                      <div className="flex items-center justify-start space-x-1">
                        {/* Botón Editar - solo icono */}
                        <div className="relative group">
                          <button 
                            ref={buttonRef}
                            onClick={() => handleEdit(cliente.id)}
                            onMouseEnter={(e) => handleTooltipShow('Editar', e.currentTarget)}
                            onMouseLeave={handleTooltipHide}
                            className="p-1 bg-green-100 text-green-700 hover:bg-green-200 rounded-md transition-all duration-200" 
                          >
                            <FiEdit className="h-4 w-4" />
                          </button>
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-[9999] min-w-max">
                            Editar
                          </div>
                        </div>
                        
                        {/* Botón Ver RUT - solo se muestra si tiene RUT adjunto */}
                        {cliente.rut && (
                          <div className="relative group">
                            <button 
                              onClick={() => handleViewRUT(cliente.rut)}
                              onMouseEnter={(e) => handleTooltipShow('Ver RUT', e.currentTarget)}
                              onMouseLeave={handleTooltipHide}
                              className="p-1 bg-purple-100 text-purple-700 hover:bg-purple-200 rounded-md transition-all duration-200"
                            >
                              <FiFileText className="h-4 w-4" />
                            </button>
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-[9999] min-w-max">
                              Ver RUT
                            </div>
                          </div>
                        )}
                        
                        {/* Botón Enviar a SAG - solo se muestra si enviado_sag = 0 */}
                        {cliente.enviado_sag === 0 && (
                          <div className="relative group">
                            <button 
                              onClick={() => handleSendToSAG(cliente.id)}
                              disabled={sendingToSAG === cliente.id}
                              onMouseEnter={(e) => handleTooltipShow(sendingToSAG === cliente.id ? 'Enviando...' : 'Enviar a SAG', e.currentTarget)}
                              onMouseLeave={handleTooltipHide}
                              className={`p-1 rounded-md transition-all duration-200 ${
                                sendingToSAG === cliente.id 
                                  ? 'bg-gray-100 text-gray-500 cursor-not-allowed' 
                                  : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                              }`}
                            >
                              {sendingToSAG === cliente.id ? (
                                <div className="animate-spin rounded-full h-4 w-4 border-b border-gray-500"></div>
                              ) : (
                                <FiSend className="h-4 w-4" />
                              )}
                            </button>
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-[9999] min-w-max">
                              {sendingToSAG === cliente.id ? "Enviando..." : "Enviar a SAG"}
                            </div>
                          </div>
                        )}
                        
                        {/* Botón Eliminar - solo se muestra si el cliente puede ser eliminado */}
                        {clientCanDelete[cliente.id] === true && (
                          <div className="relative group">
                            <button 
                              onClick={() => handleDeleteClient(cliente.id)}
                              disabled={deletingClient === cliente.id}
                              onMouseEnter={(e) => handleTooltipShow(deletingClient === cliente.id ? 'Eliminando...' : 'Eliminar', e.currentTarget)}
                              onMouseLeave={handleTooltipHide}
                              className={`p-1 rounded-md transition-all duration-200 ${
                                deletingClient === cliente.id 
                                  ? 'bg-gray-100 text-gray-500 cursor-not-allowed' 
                                  : 'bg-red-100 text-red-700 hover:bg-red-200'
                              }`}
                            >
                              {deletingClient === cliente.id ? (
                                <div className="animate-spin rounded-full h-4 w-4 border-b border-gray-500"></div>
                              ) : (
                                <FiTrash2 className="h-4 w-4" />
                              )}
                            </button>
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-[9999] min-w-max">
                              {deletingClient === cliente.id ? "Eliminando..." : "Eliminar"}
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                    <td style={{width: '15%'}}>
                      <PhoneDisplay 
                        phoneNumber={cliente.telefono_principal}
                        customerName={cliente.nombre}
                      />
                    </td>
                    <td style={{width: '17%'}}>
                      <div className="text-sm text-gray-900 email-cell">
                        {cliente.email || 'No especificado'}
                      </div>
                    </td>
                    <td style={{width: '12%'}}>
                      <div className="text-sm text-gray-900 truncate">
                        {cliente.ciudad_nombre || 'No especificado'}
                      </div>
                    </td>
                    <td style={{width: '8%'}}>
                      <div className="text-sm text-gray-900 truncate">
                        {cliente.naturaleza === 'N' ? 'Natural' : cliente.naturaleza === 'J' ? 'Jurídica' : cliente.naturaleza || 'No especificado'}
                      </div>
                    </td>
                    <td style={{width: '8%'}}>
                      <div className="text-xs text-gray-500">
                        {formatDate(cliente.created_at)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </div>
      </div>

      {/* Pagination */}
        {!loading && clientes.length > 0 && (
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.pages}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={handlePageChange}
            loading={isSearching}
          />
        )}

      {/* Modal de Edición */}
      <EditClientModal
        isOpen={showEditModal}
        onClose={handleCloseEditModal}
        clientId={editingClientId}
        onClientUpdated={handleClientUpdated}
      />

      {/* Modal de Nuevo Cliente */}
      <NewClientModal
        isOpen={showNewModal}
        onClose={handleCloseNewModal}
        onClientCreated={handleClientCreated}
      />

      {/* Portal del Tooltip */}
      {showTooltip && createPortal(
        <div 
          className="fixed bg-gray-900 text-white px-3 py-2 rounded-md text-sm whitespace-nowrap shadow-lg z-[9999]"
          style={{
            top: `${tooltipPos.top}px`,
            left: `${tooltipPos.left}px`,
            transform: 'translateX(-50%)',
          }}
        >
          {tooltipText}
        </div>,
        document.body
      )}
    </div>
  );
}
