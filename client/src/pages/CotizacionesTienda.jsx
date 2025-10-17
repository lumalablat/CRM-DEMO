import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { quotesStoreService } from '../services/quotesStoreService';
import { toast } from 'react-hot-toast';
import AdvancedFiltersQuotes from '../components/AdvancedFiltersQuotes';
import CreateQuoteModal from '../components/CreateQuoteModal';
import EditQuoteModal from '../components/EditQuoteModal';
import { 
  FiEdit3, 
  FiX, 
  FiFilter, 
  FiFileText,
  FiCheckCircle,
  FiClock,
  FiXCircle,
  FiSearch,
  FiDownload,
  FiCopy,
  FiRotateCcw,
  FiSend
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

export default function CotizacionesTienda() {
  const { user } = useAuth();
  const [cotizaciones, setCotizaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [hasActiveSearch, setHasActiveSearch] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showAnularModal, setShowAnularModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingQuoteId, setEditingQuoteId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCotizacion, setSelectedCotizacion] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [motivoAnulacion, setMotivoAnulacion] = useState('');
  const [duplicatingQuote, setDuplicatingQuote] = useState(null);
  
  // Estados para tooltip
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipText, setTooltipText] = useState('');
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);
  
  const [stats, setStats] = useState({
    total: 0,
    convertidas: 0,
    enProceso: 0,
    anuladas: 0,
    totalValor: 0,
    convertidasValor: 0,
    enProcesoValor: 0,
    anuladasValor: 0
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10
  });

  // Estados de filtros
  const [filters, setFilters] = useState({
    tipoInmueble: [],
    idCotizacion: '',
    fechaVencimiento: '',
    asesor: [],
    unidadNegocio: '',
    centroCosto: [],
    estado: [],
    dateFrom: '',
    dateTo: '',
    page: 1,
    limit: 10
  });

  // Opciones para filtros
  const [filterOptions, setFilterOptions] = useState({
    asesores: [],
    centrosCosto: [],
    estados: [],
    tiposInmueble: [],
    unidadesNegocio: []
  });

  // Verificar que el usuario sea admin
  useEffect(() => {
    if (!user || !user.roles || !user.roles.includes('admin')) {
      toast.error('Acceso denegado. Se requieren permisos de administrador.');
      return;
    }
    
    loadCotizaciones(searchTerm);
    loadFilterOptions();
    loadStats(searchTerm);
    setHasActiveSearch(searchTerm.trim() !== '' || getActiveFiltersCount() > 0);
  }, [user, filters]);

  const loadCotizaciones = async (search = '', currentFilters = filters) => {
    try {
      setLoading(true);
      const params = {
        ...currentFilters,
        search: search.trim()
      };
      const response = await quotesStoreService.getQuotes(params);
      setCotizaciones(response.data || []);
      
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
      console.error('Error:', error);
      
      // Manejo específico de errores de timeout
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        toast.error('La consulta está tardando más de lo esperado. Por favor, intente nuevamente o use filtros más específicos.');
      } else if (error.response?.status === 500) {
        toast.error('Error interno del servidor. Por favor, intente nuevamente en unos minutos.');
      } else if (error.response?.status === 404) {
        toast.error('No se encontraron cotizaciones con los criterios especificados.');
      } else {
        toast.error('Error cargando cotizaciones. Verifique su conexión e intente nuevamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const loadFilterOptions = async () => {
    try {
      const response = await quotesStoreService.getFilterOptions();
      setFilterOptions({
        asesores: response.data.asesores || [],
        centrosCosto: response.data.centrosCosto || [],
        estados: response.data.estados || [],
        tiposInmueble: response.data.tiposInmueble || [],
        unidadesNegocio: response.data.unidadesNegocio || []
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
      const response = await quotesStoreService.getStats(params);
      setStats(response.data || { 
        total: 0, 
        convertidas: 0, 
        enProceso: 0, 
        anuladas: 0,
        totalValor: 0,
        convertidasValor: 0,
        enProcesoValor: 0,
        anuladasValor: 0
      });
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
      
      // Manejo específico de errores de timeout para estadísticas
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        console.warn('Timeout cargando estadísticas - usando valores por defecto');
        // No mostrar toast para estadísticas ya que no es crítico
      } else {
        console.error('Error cargando estadísticas:', error);
      }
    }
  };

  const handleAnular = async () => {
    if (!motivoAnulacion.trim()) {
      toast.error('Debe ingresar un motivo de anulación');
      return;
    }

    if (motivoAnulacion.trim().length < 10) {
      toast.error('El motivo de anulación debe tener al menos 10 caracteres');
      return;
    }

    try {
      await quotesStoreService.anularQuote(selectedCotizacion.id, motivoAnulacion);
      toast.success('Cotización anulada exitosamente');
      setShowAnularModal(false);
      setMotivoAnulacion('');
      setSelectedCotizacion(null);
      loadCotizaciones(searchTerm, filters);
      loadStats(searchTerm, filters);
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Error anulando cotización';
      toast.error(errorMessage);
      console.error('Error:', error);
    }
  };

  const handleRevertirAnulacion = async (cotizacion) => {
    // Confirmar antes de revertir
    const confirmacion = window.confirm(
      `¿Está seguro que desea revertir la anulación de la cotización #${cotizacion.id}?\n\n` +
      `Cliente: ${cotizacion.cliente}\n` +
      `Motivo de anulación: ${cotizacion.motivo_anulacion || 'N/A'}\n\n` +
      `La cotización volverá al estado "Nueva".`
    );

    if (!confirmacion) return;

    try {
      await quotesStoreService.revertirAnulacion(cotizacion.id);
      toast.success('Anulación revertida exitosamente. La cotización volvió al estado "Nueva".');
      loadCotizaciones(searchTerm, filters);
      loadStats(searchTerm, filters);
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Error revirtiendo anulación';
      toast.error(errorMessage);
      console.error('Error:', error);
    }
  };

  const handleConvertToOrder = async (cotizacion) => {
    // Confirmar antes de convertir
    const confirmacion = window.confirm(
      `¿Está seguro que desea convertir la cotización #${cotizacion.id} a pedido?\n\n` +
      `Cliente: ${cotizacion.cliente}\n` +
      `Valor: ${formatCurrency(cotizacion.total)}\n\n` +
      `Se creará un nuevo pedido y la cotización no podrá ser editada.`
    );

    if (!confirmacion) return;

    try {
      toast.loading('Convirtiendo a pedido...', { id: 'convert' });
      await quotesStoreService.convertToOrder(cotizacion.id);
      toast.success('🚀 Cotización convertida a pedido exitosamente', { id: 'convert' });
      loadCotizaciones(searchTerm, filters);
      loadStats(searchTerm, filters);
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Error convirtiendo a pedido';
      toast.error(errorMessage, { id: 'convert' });
      console.error('Error:', error);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setIsSearching(true);
    setHasActiveSearch(searchTerm.trim() !== '' || getActiveFiltersCount() > 0);
    
    try {
      // Ejecutar ambas operaciones en paralelo
      await Promise.all([
        loadCotizaciones(searchTerm, filters),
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
      // Ejecutar ambas operaciones en paralelo
      await Promise.all([
        loadCotizaciones('', filters),
        loadStats('', filters)
      ]);
    } catch (error) {
      console.error('Error limpiando búsqueda:', error);
    } finally {
      setIsSearching(false);
    }
  };

  // Funciones para filtros avanzados
  const handleAdvancedFiltersChange = (newFilters) => {
    setFilters(newFilters);

    // Verificar si hay filtros activos
    const hasActiveFilters = Object.values(newFilters).filter(value => {
      if (Array.isArray(value)) return value.length > 0;
      return value && value.toString().trim();
    }).length > 0;
    
    setHasActiveSearch(searchTerm.trim() !== '' || hasActiveFilters);
    // Cargar sin activar spinner del buscador
    Promise.all([
      loadCotizaciones(searchTerm, newFilters),
      loadStats(searchTerm, newFilters)
    ]).catch(() => {});
  };

  const handleClearAdvancedFilters = () => {
    const clearedFilters = {
      tipoInmueble: [],
      idCotizacion: '',
      fechaVencimiento: '',
      asesor: [],
      unidadNegocio: '',
      centroCosto: [],
      estado: [],
      dateFrom: '',
      dateTo: '',
      page: 1,
      limit: 10
    };
    setFilters(clearedFilters);
    setHasActiveSearch(searchTerm.trim() !== '');
    // Asegurar que el spinner del buscador no quede activo
    setIsSearching(false);
    Promise.all([
      loadCotizaciones(searchTerm, clearedFilters),
      loadStats(searchTerm, clearedFilters)
    ]).catch(() => {});
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.tipoInmueble && Array.isArray(filters.tipoInmueble) && filters.tipoInmueble.length > 0) count++;
    if (filters.idCotizacion && filters.idCotizacion.toString().trim()) count++;
    if (filters.fechaVencimiento && filters.fechaVencimiento.toString().trim()) count++;
    if (filters.asesor && Array.isArray(filters.asesor) && filters.asesor.length > 0) count++;
    if (filters.unidadNegocio && filters.unidadNegocio.toString().trim()) count++;
    if (filters.centroCosto && Array.isArray(filters.centroCosto) && filters.centroCosto.length > 0) count++;
    if (filters.estado && Array.isArray(filters.estado) && filters.estado.length > 0) count++;
    if (filters.dateFrom && filters.dateFrom.toString().trim()) count++;
    if (filters.dateTo && filters.dateTo.toString().trim()) count++;
    return count;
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

  const handleEdit = (cotizacion) => {
    setSelectedCotizacion(cotizacion);
    setEditingQuoteId(cotizacion.id);
    setShowEditModal(true);
  };

  const handleDuplicate = async (cotizacion) => {
    try {
      toast.loading('Cargando datos para duplicar...', { id: 'duplicate' });
      
      // Cargar los datos completos de la cotización
      const [quoteResponse, productsResponse] = await Promise.all([
        quotesStoreService.getQuote(cotizacion.id),
        quotesStoreService.getQuoteProducts(cotizacion.id)
      ]);
      
      // Preparar datos para duplicar
      setDuplicatingQuote({
        ...quoteResponse.data,
        products: productsResponse.data || []
      });
      
      // Abrir modal de creación con datos pre-cargados
      setShowCreateModal(true);
      
      toast.success('Datos cargados. Modifique lo necesario y guarde.', { id: 'duplicate' });
    } catch (error) {
      console.error('Error duplicando cotización:', error);
      toast.error('Error al cargar datos de la cotización', { id: 'duplicate' });
    }
  };

  // Función de exportación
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

      const response = await quotesStoreService.exportQuotes(params);
      
      // Crear blob y descargar archivo
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Cotizaciones_Tienda_Fokuss_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      alert('Archivo exportado exitosamente');
    } catch (error) {
      console.error('Error exporting quotes:', error);
      alert('Error al exportar cotizaciones: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsExporting(false);
    }
  };

  const handleAnularClick = (cotizacion) => {
    setSelectedCotizacion(cotizacion);
    setMotivoAnulacion(''); // Limpiar motivo anterior
    setShowAnularModal(true);
  };

  const handleDownloadPDF = async (cotizacion) => {
    try {
      toast.loading('Generando PDF...', { id: 'pdf-download' });
      
      // Llamar al servicio para generar y descargar el PDF
      const response = await quotesStoreService.downloadQuotePDF(cotizacion.id);
      
      // Crear blob y descargar archivo
      const blob = new Blob([response.data], {
        type: 'application/pdf'
      });
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cotizacion_${cotizacion.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('PDF descargado exitosamente', { id: 'pdf-download' });
    } catch (error) {
      console.error('Error descargando PDF:', error);
      toast.error('Error al generar el PDF', { id: 'pdf-download' });
    }
  };

  const handlePageChange = (newPage) => {
    const newFilters = { ...filters, page: newPage };
    setFilters(newFilters);
    loadCotizaciones(searchTerm, newFilters);
    loadStats(searchTerm, newFilters);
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

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (date) => {
    if (!date) return '-';
    // Para fechas en formato YYYY-MM-DD, crear la fecha en zona horaria local
    if (typeof date === 'string' && date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = date.split('-');
      return new Date(year, month - 1, day).toLocaleDateString('es-CO');
    }
    return new Date(date).toLocaleDateString('es-CO');
  };

  const isVencida = (fechaVencimiento) => {
    if (!fechaVencimiento) return false;
    // Para fechas en formato YYYY-MM-DD, crear la fecha en zona horaria local
    if (typeof fechaVencimiento === 'string' && fechaVencimiento.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = fechaVencimiento.split('-');
      const fechaVenc = new Date(year, month - 1, day);
      const hoy = new Date();
      // Comparar solo la fecha, sin la hora
      hoy.setHours(0, 0, 0, 0);
      fechaVenc.setHours(0, 0, 0, 0);
      return fechaVenc < hoy;
    }
    return new Date(fechaVencimiento) < new Date();
  };

  const getEstadoColor = (estado) => {
    switch (estado) {
      case 'aprobada':
        return 'bg-green-100 text-green-800';
      case 'enviada':
        return 'bg-yellow-100 text-yellow-800';
      case 'anulada':
        return 'bg-red-100 text-red-800';
      case 'borrador':
        return 'bg-gray-100 text-gray-800';
      case 'rechazada':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!user || !user.roles || !user.roles.includes('admin')) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Acceso Denegado</h1>
          <p className="text-gray-600">Se requieren permisos de administrador para acceder a esta sección.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      {/* Título móvil */}
      <div className="mb-8 md:hidden">
        <h1 className="text-2xl font-bold text-gray-900">Cotizaciones Tienda</h1>
        <p className="text-gray-600 mt-1">Gestión y administración de cotizaciones de tienda</p>
      </div>

      {/* Action Buttons */}
      <div className="mb-8 flex justify-end space-x-3">
        <button 
          onClick={handleExport}
          disabled={isExporting || cotizaciones.length === 0}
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
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          <FiFileText className="h-4 w-4 mr-2" />
          Crear Cotización
        </button>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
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
                  Total Cotizaciones
                  {hasActiveSearch && (
                    <span className="ml-1 text-xs text-green-600 font-normal">
                      (filtrado)
                    </span>
                  )}
                </p>
                <StatCard 
                  number={stats.total} 
                  value={stats.totalValor} 
                  isSearchActive={hasActiveSearch}
                  formatCurrency={formatCurrency}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card-modern">
          <div className="card-body-modern">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <FiCheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Convertidas
                  {hasActiveSearch && (
                    <span className="ml-1 text-xs text-green-600 font-normal">
                      (filtrado)
                    </span>
                  )}
                </p>
                <StatCard 
                  number={stats.convertidas} 
                  value={stats.convertidasValor} 
                  isSearchActive={hasActiveSearch}
                  formatCurrency={formatCurrency}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card-modern">
          <div className="card-body-modern">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <FiClock className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  En Proceso
                  {hasActiveSearch && (
                    <span className="ml-1 text-xs text-green-600 font-normal">
                      (filtrado)
                    </span>
                  )}
                </p>
                <StatCard 
                  number={stats.enProceso} 
                  value={stats.enProcesoValor} 
                  isSearchActive={hasActiveSearch}
                  formatCurrency={formatCurrency}
                />
              </div>
            </div>
          </div>
        </div>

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
                  Anuladas
                  {hasActiveSearch && (
                    <span className="ml-1 text-xs text-green-600 font-normal">
                      (filtrado)
                    </span>
                  )}
                </p>
                <StatCard 
                  number={stats.anuladas} 
                  value={stats.anuladasValor} 
                  isSearchActive={hasActiveSearch}
                  formatCurrency={formatCurrency}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Buscador */}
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
                placeholder="Buscar por ID, cliente, asesor, unidad de negocio, centro de costo, estado, tipo inmueble..."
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
                <span>
                  Buscando... Las consultas complejas pueden tardar hasta 30 segundos
                  <span className="block text-xs text-gray-500 mt-1">
                    💡 Tip: Use filtros más específicos para acelerar la búsqueda
                  </span>
                </span>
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
                <span className="ml-2 text-xs text-lime-600">
                  ✨ Búsqueda inteligente: ignora mayúsculas y acentos
                </span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Filtros Avanzados */}
      <AdvancedFiltersQuotes
        filters={filters}
        onFiltersChange={handleAdvancedFiltersChange}
        isVisible={showAdvancedFilters}
        onToggle={() => setShowAdvancedFilters(!showAdvancedFilters)}
        onClear={handleClearAdvancedFilters}
        activeFiltersCount={getActiveFiltersCount()}
        filterOptions={filterOptions}
      />

      {/* Tabla de Cotizaciones */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#CCFF26] mx-auto"></div>
            <p className="text-gray-500 mt-4">Cargando cotizaciones...</p>
            <p className="text-xs text-gray-400 mt-2">
              Las consultas complejas pueden tardar hasta 30 segundos
            </p>
            <div className="mt-3 flex justify-center">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-[#CCFF26] rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-[#CCFF26] rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                <div className="w-2 h-2 bg-[#CCFF26] rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
              </div>
            </div>
          </div>
        ) : cotizaciones.length === 0 ? (
          <div className="text-center py-12">
            <FiFileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No hay cotizaciones</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? `No se encontraron cotizaciones para "${searchTerm}"` : 
               getActiveFiltersCount() > 0 ? 'No se encontraron cotizaciones con los filtros aplicados.' : 
               'No se encontraron cotizaciones.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    No. Cotización
                  </th>
                  <th className="px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '18%', minWidth: '120px'}}>
                    Acciones
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                    Nro Versión
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Cliente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Valor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fecha
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fecha Vencimiento
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Asesor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    UEN
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Centro Costo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Motivo Anulación
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {cotizaciones.map((cotizacion, index) => (
                  <tr key={`${cotizacion.id}-${index}`} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {cotizacion.id_original || cotizacion.id}
                    </td>
                    <td className="px-2 py-4 whitespace-nowrap text-center text-sm font-medium" style={{width: '18%', minWidth: '120px'}}>
                      <div className="flex justify-center space-x-1">
                        <button
                          onClick={() => handleEdit(cotizacion)}
                          onMouseEnter={(e) => handleTooltipShow('Editar', e.currentTarget)}
                          onMouseLeave={handleTooltipHide}
                          className="p-1 bg-green-100 text-green-700 hover:bg-green-200 rounded-md transition-all duration-200"
                        >
                          <FiEdit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDuplicate(cotizacion)}
                          onMouseEnter={(e) => handleTooltipShow('Duplicar', e.currentTarget)}
                          onMouseLeave={handleTooltipHide}
                          className="p-1 bg-purple-100 text-purple-700 hover:bg-purple-200 rounded-md transition-all duration-200"
                        >
                          <FiCopy className="h-4 w-4" />
                        </button>
                        {cotizacion.estado !== 'Anulada' && !cotizacion.converted_to_order && (
                          <button
                            onClick={() => handleConvertToOrder(cotizacion)}
                            onMouseEnter={(e) => handleTooltipShow('Convertir a pedido', e.currentTarget)}
                            onMouseLeave={handleTooltipHide}
                            className="p-1 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-md transition-all duration-200"
                          >
                            <FiSend className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDownloadPDF(cotizacion)}
                          onMouseEnter={(e) => handleTooltipShow('Descargar PDF', e.currentTarget)}
                          onMouseLeave={handleTooltipHide}
                          className="p-1 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md transition-all duration-200"
                        >
                          <FiDownload className="h-4 w-4" />
                        </button>
                        {cotizacion.estado === 'Anulada' ? (
                          <button
                            onClick={() => handleRevertirAnulacion(cotizacion)}
                            onMouseEnter={(e) => handleTooltipShow('Revertir anulación', e.currentTarget)}
                            onMouseLeave={handleTooltipHide}
                            className="p-1 bg-orange-100 text-orange-700 hover:bg-orange-200 rounded-md transition-all duration-200"
                          >
                            <FiRotateCcw className="h-4 w-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleAnularClick(cotizacion)}
                            onMouseEnter={(e) => handleTooltipShow('Anular', e.currentTarget)}
                            onMouseLeave={handleTooltipHide}
                            className="p-1 bg-red-100 text-red-700 hover:bg-red-200 rounded-md transition-all duration-200"
                          >
                            <FiX className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900 w-24">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        v{cotizacion.version || 1}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {cotizacion.cliente}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                      {formatCurrency(cotizacion.total)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(cotizacion.created_at)}
                    </td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm ${
                      isVencida(cotizacion.fecha_vencimiento) ? 'text-red-600 font-medium' : 'text-gray-900'
                    }`}>
                      {formatDate(cotizacion.fecha_vencimiento)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {cotizacion.asesor}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {cotizacion.unidad_negocio}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {cotizacion.centro_costo}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getEstadoColor(cotizacion.estado)}`}>
                        {cotizacion.estado}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {cotizacion.motivo_anulacion || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
                cotizaciones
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
                  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Anulación */}
      {showAnularModal && selectedCotizacion && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">
                Anular Cotización #{selectedCotizacion.id}
              </h3>
              <button
                onClick={() => {
                  setShowAnularModal(false);
                  setMotivoAnulacion('');
                  setSelectedCotizacion(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-2">
                  <strong>Cliente:</strong> {selectedCotizacion.cliente}
                </p>
                <p className="text-sm text-gray-600 mb-2">
                  <strong>Valor:</strong> {formatCurrency(selectedCotizacion.total)}
                </p>
                <p className="text-sm text-gray-600">
                  <strong>Fecha:</strong> {formatDate(selectedCotizacion.created_at)}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Motivo de anulación * 
                  <span className={`ml-2 text-xs ${motivoAnulacion.trim().length < 10 ? 'text-red-500' : 'text-green-500'}`}>
                    ({motivoAnulacion.trim().length}/10 caracteres mínimo)
                  </span>
                </label>
                <textarea
                  value={motivoAnulacion}
                  onChange={(e) => setMotivoAnulacion(e.target.value)}
                  rows={4}
                  className={`w-full rounded-md shadow-sm border-2 focus:ring-2 focus:ring-red-500 ${
                    motivoAnulacion.trim().length > 0 && motivoAnulacion.trim().length < 10
                      ? 'border-red-400 focus:border-red-500 bg-red-50'
                      : 'border-gray-400 focus:border-red-500'
                  }`}
                  placeholder="Ingrese el motivo por el cual se anula esta cotización (mínimo 10 caracteres)..."
                  required
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 p-6 border-t border-gray-200">
              <button
                onClick={() => {
                  setShowAnularModal(false);
                  setMotivoAnulacion('');
                  setSelectedCotizacion(null);
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              >
                Cancelar
              </button>
              <button
                onClick={handleAnular}
                disabled={motivoAnulacion.trim().length < 10}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Anular Cotización
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Edición */}
      {showEditModal && editingQuoteId && (
        <EditQuoteModal 
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setEditingQuoteId(null);
            setSelectedCotizacion(null);
          }}
          onSuccess={() => {
            setShowEditModal(false);
            setEditingQuoteId(null);
            setSelectedCotizacion(null);
            loadCotizaciones(searchTerm, filters);
            loadStats(searchTerm, filters);
            toast.success('Cotización actualizada exitosamente');
          }}
          quoteId={editingQuoteId}
        />
      )}

      {/* Modal de Creación de Cotización */}
      {showCreateModal && (
        <CreateQuoteModal 
          isOpen={showCreateModal}
          onClose={() => {
            setShowCreateModal(false);
            setDuplicatingQuote(null);
          }}
          onSuccess={() => {
            setShowCreateModal(false);
            setDuplicatingQuote(null);
            loadCotizaciones(searchTerm, filters);
            loadStats(searchTerm, filters);
            toast.success('Cotización creada exitosamente');
          }}
          duplicateData={duplicatingQuote}
        />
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
  );
}
