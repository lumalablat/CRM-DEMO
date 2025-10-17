import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { cashReceiptsStoreService } from '../services/cashReceiptsStoreService';
import { toast } from 'react-hot-toast';
import AdvancedFiltersReceipts from '../components/AdvancedFiltersReceipts';
import { 
  FiDollarSign,
  FiCheckCircle,
  FiClock,
  FiXCircle,
  FiSearch,
  FiFilter,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiFileText,
  FiEdit3,
  FiSend,
  FiDownload
} from 'react-icons/fi';

// Componente para números animados
const AnimatedNumber = ({ value, isSearchActive }) => {
  return (
    <p className={`text-2xl font-bold transition-all duration-300 ${
      isSearchActive ? 'text-green-600 scale-105' : 'text-gray-900'
    }`}>
      {value}
    </p>
  );
};

// Componente para mostrar número y valor monetario
const StatCard = ({ number, value, isSearchActive, formatCurrency }) => {
  return (
    <div>
      <AnimatedNumber value={number} isSearchActive={isSearchActive} />
      <p className={`text-sm font-medium transition-all duration-300 ${
        isSearchActive ? 'text-green-500' : 'text-gray-600'
      }`}>
        {formatCurrency(value)}
      </p>
    </div>
  );
};

export default function RecibosCajaTienda() {
  const { user } = useAuth();
  const [recibos, setRecibos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [hasActiveSearch, setHasActiveSearch] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    totalMonto: 0,
    nuevos: 0,
    nuevosMonto: 0,
    anulados: 0,
    anuladosMonto: 0
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10
  });
  
  // Estados para tooltip
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipText, setTooltipText] = useState('');
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);

  const [filters, setFilters] = useState({
    asesor: [],
    unidadNegocio: '',
    estado: [],
    enviadoSAG: '',
    dateFrom: '',
    dateTo: '',
    page: 1,
    limit: 10
  });

  const [filterOptions, setFilterOptions] = useState({
    asesores: [],
    unidadesNegocio: [],
    estados: []
  });

  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Verificar permisos de admin
  useEffect(() => {
    if (!user || !user.roles || !user.roles.includes('admin')) {
      toast.error('Acceso denegado. Se requieren permisos de administrador.');
      return;
    }
    
    loadRecibos(searchTerm, filters);
    loadFilterOptions();
    loadStats(searchTerm, filters);
    setHasActiveSearch(searchTerm.trim() !== '' || getActiveFiltersCount() > 0);
  }, [user, filters]);

  const loadRecibos = async (search = '', currentFilters = filters) => {
    try {
      setLoading(true);
      const params = {
        ...currentFilters,
        search: search.trim()
      };
      const response = await cashReceiptsStoreService.getReceipts(params);
      setRecibos(response.data || []);
      
      if (response.pagination) {
        setPagination({
          currentPage: response.pagination.page,
          totalPages: response.pagination.pages,
          totalItems: response.pagination.total,
          itemsPerPage: response.pagination.limit
        });
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Error cargando recibos');
    } finally {
      setLoading(false);
    }
  };

  const loadFilterOptions = async () => {
    try {
      const response = await cashReceiptsStoreService.getFilterOptions();
      setFilterOptions({
        clientes: response.data.clientes || [],
        asesores: response.data.asesores || [],
        unidadesNegocio: response.data.unidadesNegocio || [],
        estados: response.data.estados || []
      });
    } catch (error) {
      console.error('Error cargando opciones de filtros:', error);
    }
  };

  const loadStats = async (search = '', currentFilters = filters) => {
    try {
      const params = {
        search: search.trim(),
        ...currentFilters
      };
      const response = await cashReceiptsStoreService.getStats(params);
      if (response && response.success) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setIsSearching(true);
    setHasActiveSearch(searchTerm.trim() !== '' || getActiveFiltersCount() > 0);
    
    try {
      await Promise.all([
        loadRecibos(searchTerm, filters),
        loadStats(searchTerm, filters)
      ]);
    } catch (error) {
      console.error('Error en búsqueda:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleClearSearch = async () => {
    setSearchTerm('');
    setIsSearching(true);
    setHasActiveSearch(getActiveFiltersCount() > 0);
    
    try {
      await Promise.all([
        loadRecibos('', filters),
        loadStats('', filters)
      ]);
    } catch (error) {
      console.error('Error limpiando búsqueda:', error);
    } finally {
      setIsSearching(false);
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

  // Funciones para filtros avanzados
  const handleAdvancedFiltersChange = async (newFilters) => {
    setFilters(newFilters);
    setIsSearching(true);
    
    // Verificar si hay filtros activos
    const hasActiveFilters = Object.values(newFilters).filter(value => {
      if (Array.isArray(value)) return value.length > 0;
      return value && value.toString().trim();
    }).length > 0;
    
    setHasActiveSearch(searchTerm.trim() !== '' || hasActiveFilters);
    
    try {
      await Promise.all([
        loadRecibos(searchTerm, newFilters),
        loadStats(searchTerm, newFilters)
      ]);
    } catch (error) {
      console.error('Error aplicando filtros:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleClearAdvancedFilters = async () => {
    const clearedFilters = {
      asesor: [],
      unidadNegocio: '',
      estado: [],
      enviadoSAG: '',
      dateFrom: '',
      dateTo: '',
      page: 1,
      limit: 10
    };
    setFilters(clearedFilters);
    setHasActiveSearch(searchTerm.trim() !== '');
    setIsSearching(true);
    
    try {
      await Promise.all([
        loadRecibos(searchTerm, clearedFilters),
        loadStats(searchTerm, clearedFilters)
      ]);
    } catch (error) {
      console.error('Error limpiando filtros:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.asesor && Array.isArray(filters.asesor) && filters.asesor.length > 0) count++;
    if (filters.unidadNegocio && filters.unidadNegocio.trim()) count++;
    if (filters.estado && Array.isArray(filters.estado) && filters.estado.length > 0) count++;
    if (filters.enviadoSAG && filters.enviadoSAG.trim()) count++;
    if (filters.dateFrom && filters.dateFrom.trim()) count++;
    if (filters.dateTo && filters.dateTo.trim()) count++;
    return count;
  };

  // Función de exportación a Excel
  const handleExport = async () => {
    try {
      setIsExporting(true);
      
      // Confirmar si hay muchos registros
      if (pagination.totalItems > 1000) {
        const confirmed = window.confirm(
          `Se exportarán ${pagination.totalItems} registros. Esto puede tomar varios minutos. ¿Desea continuar?`
        );
        if (!confirmed) {
          setIsExporting(false);
          return;
        }
      }

      const params = {
        search: searchTerm.trim(),
        ...Object.fromEntries(
          Object.entries(filters).filter(([key, value]) => {
            if (key === 'page' || key === 'limit') return false;
            if (Array.isArray(value)) return value.length > 0;
            return value && value.toString().trim();
          })
        )
      };

      const response = await cashReceiptsStoreService.exportReceipts(params);
      
      // Crear blob y descargar archivo
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Recibos_Caja_Tienda_Fokuss_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      alert('Archivo exportado exitosamente');
    } catch (error) {
      console.error('Error exporting receipts:', error);
      alert('Error al exportar recibos de caja: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsExporting(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CO', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  const getEstadoBadge = (estadoId, estadoNombre) => {
    // Mapeo de colores según el ID del estado
    const colorsByEstadoId = {
      1: 'bg-blue-100 text-blue-800',    // Nuevo
      2: 'bg-red-100 text-red-800'        // Anulado
    };
    
    const color = colorsByEstadoId[estadoId] || 'bg-gray-100 text-gray-800';
    
    return (
      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${color}`}>
        {estadoNombre || 'Desconocido'}
      </span>
    );
  };

  const handlePageChange = (newPage) => {
    const newFilters = { ...filters, page: newPage };
    setFilters(newFilters);
    loadRecibos(searchTerm, newFilters);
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

  if (!user || !user.roles || !user.roles.includes('admin')) {
    return (
      <div className="text-center py-12">
        <FiXCircle className="mx-auto h-12 w-12 text-red-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Acceso Denegado</h3>
        <p className="mt-1 text-sm text-gray-500">
          No tienes permisos para acceder a esta sección.
        </p>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8">
      {/* Título móvil */}
      <div className="mb-8 md:hidden">
        <h1 className="text-2xl font-bold text-gray-900">Recibos de Caja Tienda</h1>
        <p className="text-gray-600 mt-1">Gestión de recibos de caja de la tienda</p>
      </div>

      {/* Action Buttons */}
      <div className="mb-8 flex justify-end space-x-3">
        <button 
          onClick={handleExport}
          disabled={isExporting || recibos.length === 0}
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
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {/* Total Recibos */}
        <div className="card-modern">
          <div className="card-body-modern">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-[#CCFF26] bg-opacity-20 rounded-lg flex items-center justify-center">
                  <FiFileText className="h-6 w-6 text-[#CCFF26]" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Total Recibos
                  {hasActiveSearch && (<span className="ml-1 text-xs text-green-600 font-normal">(filtrado)</span>)}
                </p>
                <StatCard 
                  number={stats.total} 
                  value={stats.totalMonto} 
                  isSearchActive={hasActiveSearch}
                  formatCurrency={formatCurrency}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Nuevos */}
        <div className="card-modern">
          <div className="card-body-modern">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <FiFileText className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Nuevos
                  {hasActiveSearch && (<span className="ml-1 text-xs text-green-600 font-normal">(filtrado)</span>)}
                </p>
                <StatCard 
                  number={stats.nuevos} 
                  value={stats.nuevosMonto} 
                  isSearchActive={hasActiveSearch}
                  formatCurrency={formatCurrency}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Anulados */}
        <div className="card-modern">
          <div className="card-body-modern">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <FiXCircle className="h-6 w-6 text-red-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Anulados
                  {hasActiveSearch && (<span className="ml-1 text-xs text-green-600 font-normal">(filtrado)</span>)}
                </p>
                <StatCard 
                  number={stats.anulados} 
                  value={stats.anuladosMonto} 
                  isSearchActive={hasActiveSearch}
                  formatCurrency={formatCurrency}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Barra de búsqueda */}
      <div className="bg-white shadow rounded-lg p-4 mb-6">
        <form onSubmit={handleSearch} className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiSearch className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-[#CCFF26] focus:border-[#CCFF26] sm:text-sm"
                placeholder="Buscar por No. Recibo, Cliente, Asesor..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                disabled={isSearching}
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-gray-900 bg-[#CCFF26] hover:bg-[#b8e620] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#CCFF26] disabled:opacity-50"
            disabled={isSearching}
          >
            <FiSearch className="h-4 w-4 mr-2" />
            Buscar
          </button>
          <button
            type="button"
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className={`inline-flex items-center px-4 py-2 border rounded-md shadow-sm text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#CCFF26] ${
              showAdvancedFilters
                ? 'border-[#CCFF26] text-gray-900 bg-lime-50'
                : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
            }`}
          >
            <FiFilter className="h-4 w-4 mr-2" />
            Filtros
            {getActiveFiltersCount() > 0 && (
              <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold leading-none text-black bg-[#CCFF26] rounded-full">
                {getActiveFiltersCount()}
              </span>
            )}
          </button>
          {searchTerm && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              disabled={isSearching}
            >
              <FiX className="h-4 w-4 mr-2" />
              Limpiar
            </button>
          )}
        </form>
        
        {/* Indicador de resultados de búsqueda */}
        {(searchTerm || getActiveFiltersCount() > 0) && (
          <div className="mt-3 text-sm text-gray-600">
            {isSearching ? (
              <span className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#CCFF26] mr-2"></div>
                Buscando...
              </span>
            ) : (
              <span>
                {pagination.totalItems} resultado{pagination.totalItems !== 1 ? 's' : ''} encontrado{pagination.totalItems !== 1 ? 's' : ''}
                {searchTerm && ` para "${searchTerm}"`}
                {getActiveFiltersCount() > 0 && (
                  <span className="ml-2 text-xs text-blue-600">
                    📋 {getActiveFiltersCount()} filtro{getActiveFiltersCount() !== 1 ? 's' : ''} aplicado{getActiveFiltersCount() !== 1 ? 's' : ''}
                  </span>
                )}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Filtros Avanzados */}
      <AdvancedFiltersReceipts
        filters={filters}
        onFiltersChange={handleAdvancedFiltersChange}
        isVisible={showAdvancedFilters}
        onToggle={() => setShowAdvancedFilters(!showAdvancedFilters)}
        onClear={handleClearAdvancedFilters}
        activeFiltersCount={getActiveFiltersCount()}
        filterOptions={filterOptions}
      />

      {/* Tabla de Recibos */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#CCFF26] mx-auto"></div>
            <p className="text-gray-500 mt-4">Cargando recibos...</p>
          </div>
        ) : recibos.length === 0 ? (
          <div className="text-center py-12">
            <FiFileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No hay recibos</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? `No se encontraron recibos para "${searchTerm}"` : 
               getActiveFiltersCount() > 0 ? 'No se encontraron recibos con los filtros aplicados.' : 
               'No se encontraron recibos.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    No. Recibo
                  </th>
                  <th className="px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '18%', minWidth: '120px'}}>
                    Acciones
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-48">
                    Cliente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Monto
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Pedido
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fecha Creación
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    UEN
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Asesor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Enviado SAG
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recibos.map((recibo) => (
                  <tr key={recibo.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {recibo.consecutivo || `#${recibo.id}`}
                    </td>
                    <td className="px-2 py-4 whitespace-nowrap text-center text-sm font-medium" style={{width: '18%', minWidth: '120px'}}>
                      <div className="flex justify-center space-x-1">
                        <button
                          onClick={() => toast.info('Función de editar en desarrollo')}
                          onMouseEnter={(e) => handleTooltipShow('Editar', e.currentTarget)}
                          onMouseLeave={handleTooltipHide}
                          className="p-1 bg-green-100 text-green-700 hover:bg-green-200 rounded-md transition-all duration-200"
                        >
                          <FiEdit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => toast.info('Función de enviar a SAG en desarrollo')}
                          onMouseEnter={(e) => handleTooltipShow('Enviar a SAG', e.currentTarget)}
                          onMouseLeave={handleTooltipHide}
                          className="p-1 bg-purple-100 text-purple-700 hover:bg-purple-200 rounded-md transition-all duration-200"
                        >
                          <FiSend className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 w-48">
                      <div className="break-words">
                        {recibo.cliente_nombre || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                      {formatCurrency(recibo.total)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {recibo.pedido_consecutivo || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(recibo.created_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {recibo.unidad_negocio === 'F' ? 'Fokuss' : recibo.unidad_negocio === 'L' ? 'Lumen' : recibo.unidad_negocio || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {recibo.creado_por_nombre || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        recibo.sended_to_sag === 1 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {recibo.sended_to_sag === 1 ? 'Sí' : 'No'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {getEstadoBadge(recibo.estado, recibo.estado_nombre)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Controles de Paginación */}
        {pagination.totalPages > 1 && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6 mt-4">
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
                  recibos
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <button
                    onClick={handlePreviousPage}
                    disabled={pagination.currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="sr-only">Anterior</span>
                    <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </button>
                  
                  {generatePageNumbers().map((pageNumber) => (
                    <button
                      key={pageNumber}
                      onClick={() => handlePageChange(pageNumber)}
                      className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                        pageNumber === pagination.currentPage
                          ? 'z-10 bg-[#CCFF26] border-[#CCFF26] text-[#1D1D1B]'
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
                    <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                    </svg>
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}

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
    </div>
  );
}

