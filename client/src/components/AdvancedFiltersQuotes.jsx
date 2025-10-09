import { useState, useEffect } from 'react';
import { FiFilter, FiX, FiCalendar, FiUser, FiHome, FiDollarSign, FiCheck, FiChevronDown, FiFileText } from 'react-icons/fi';

export default function AdvancedFiltersQuotes({ 
  filters, 
  onFiltersChange, 
  isVisible, 
  onToggle, 
  onClear,
  activeFiltersCount,
  filterOptions 
}) {
  const [localFilters, setLocalFilters] = useState(filters);
  const [selectedEstados, setSelectedEstados] = useState([]);
  const [showEstadosDropdown, setShowEstadosDropdown] = useState(false);
  const [estadoSearchTerm, setEstadoSearchTerm] = useState('');
  const [selectedAsesores, setSelectedAsesores] = useState([]);
  const [showAsesoresDropdown, setShowAsesoresDropdown] = useState(false);
  const [asesorSearchTerm, setAsesorSearchTerm] = useState('');
  const [selectedCentrosCosto, setSelectedCentrosCosto] = useState([]);
  const [showCentrosCostoDropdown, setShowCentrosCostoDropdown] = useState(false);
  const [centroCostoSearchTerm, setCentroCostoSearchTerm] = useState('');
  const [activePreset, setActivePreset] = useState(null);
  const [selectedTiposInmueble, setSelectedTiposInmueble] = useState([]);
  const [showTiposDropdown, setShowTiposDropdown] = useState(false);

  // Sincronizar filtros locales con props
  useEffect(() => {
    setLocalFilters(filters);
    // Inicializar estados seleccionados desde filtros
    if (filters.estado && filters.estado.length > 0) {
      const estadoNames = filters.estado.map(id => {
        const estado = filterOptions.estados.find(e => e.id === id);
        return estado ? estado.estado : null;
      }).filter(name => name !== null);
      setSelectedEstados(estadoNames);
    } else {
      setSelectedEstados([]);
    }
    
    // Inicializar asesores seleccionados desde filtros
    if (filters.asesor && Array.isArray(filters.asesor) && filters.asesor.length > 0) {
      const asesorNames = filters.asesor.map(id => {
        const asesor = filterOptions.asesores.find(a => a.id === id);
        return asesor ? asesor.full_name : null;
      }).filter(name => name !== null);
      setSelectedAsesores(asesorNames);
    } else {
      setSelectedAsesores([]);
    }
    
    // Inicializar centros de costo seleccionados desde filtros
    if (filters.centroCosto && Array.isArray(filters.centroCosto) && filters.centroCosto.length > 0) {
      const centroNames = filters.centroCosto.map(id => {
        const centro = filterOptions.centrosCosto.find(c => c.id === id);
        return centro ? centro.nombre : null;
      }).filter(name => name !== null);
      setSelectedCentrosCosto(centroNames);
    } else {
      setSelectedCentrosCosto([]);
    }

    // Inicializar tipos de inmueble seleccionados desde filtros
    if (filters.tipoInmueble && Array.isArray(filters.tipoInmueble) && filters.tipoInmueble.length > 0) {
      const tipoNames = filters.tipoInmueble.map(id => {
        const tipo = filterOptions.tiposInmueble.find(t => t.id === id);
        return tipo ? tipo.tipo_inmueble : null;
      }).filter(name => name !== null);
      setSelectedTiposInmueble(tipoNames);
    } else {
      setSelectedTiposInmueble([]);
    }
  }, [filters, filterOptions.estados, filterOptions.asesores, filterOptions.centrosCosto, filterOptions.tiposInmueble]);

  const handleFilterChange = (key, value) => {
    // Si se cambian las fechas manualmente, desactivar preset
    if (key === 'dateFrom' || key === 'dateTo') {
      setActivePreset(null);
    }
    
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
  };

  // Funciones para manejo de tipos de inmueble múltiples
  const handleTipoInmuebleToggle = (tipoName) => {
    const tipoObj = filterOptions.tiposInmueble.find(tipo => tipo.tipo_inmueble === tipoName);
    if (!tipoObj) return;

    const newSelectedTipos = selectedTiposInmueble.includes(tipoName)
      ? selectedTiposInmueble.filter(t => t !== tipoName)
      : [...selectedTiposInmueble, tipoName];

    setSelectedTiposInmueble(newSelectedTipos);

    const tipoIds = newSelectedTipos.map(name => {
      const tipo = filterOptions.tiposInmueble.find(t => t.tipo_inmueble === name);
      return tipo ? tipo.id : null;
    }).filter(id => id !== null);

    handleFilterChange('tipoInmueble', tipoIds);
  };

  const handleSelectAllTipos = () => {
    const allTipoNames = filterOptions.tiposInmueble
      .filter(tipo => tipo && tipo.tipo_inmueble && typeof tipo.tipo_inmueble === 'string')
      .map(tipo => tipo.tipo_inmueble);
    setSelectedTiposInmueble(allTipoNames);

    const allTipoIds = filterOptions.tiposInmueble
      .filter(tipo => tipo && tipo.id)
      .map(tipo => tipo.id);
    handleFilterChange('tipoInmueble', allTipoIds);
  };

  const handleDeselectAllTipos = () => {
    setSelectedTiposInmueble([]);
    handleFilterChange('tipoInmueble', []);
  };

  // Funciones para manejo de estados múltiples
  const handleEstadoToggle = (estadoName) => {
    // Encontrar el estado object para obtener su ID
    const estadoObj = filterOptions.estados.find(estado => estado.estado === estadoName);
    if (!estadoObj) return;
    
    const newSelectedEstados = selectedEstados.includes(estadoName)
      ? selectedEstados.filter(e => e !== estadoName)
      : [...selectedEstados, estadoName];
    
    setSelectedEstados(newSelectedEstados);
    
    // Enviar los IDs al backend, no los nombres
    const estadoIds = newSelectedEstados.map(name => {
      const estado = filterOptions.estados.find(e => e.estado === name);
      return estado ? estado.id : null;
    }).filter(id => id !== null);
    
    handleFilterChange('estado', estadoIds);
  };

  const handleSelectAllEstados = () => {
    const allEstadoNames = filterOptions.estados
      .filter(estado => estado && estado.estado && typeof estado.estado === 'string')
      .map(estado => estado.estado);
    setSelectedEstados(allEstadoNames);
    
    // Enviar todos los IDs al backend
    const allEstadoIds = filterOptions.estados
      .filter(estado => estado && estado.id)
      .map(estado => estado.id);
    handleFilterChange('estado', allEstadoIds);
  };

  const handleDeselectAllEstados = () => {
    setSelectedEstados([]);
    handleFilterChange('estado', []);
  };

  // Funciones para manejo de asesores múltiples
  const handleAsesorToggle = (asesorName) => {
    // Encontrar el asesor object para obtener su ID
    const asesorObj = filterOptions.asesores.find(asesor => asesor.full_name === asesorName);
    if (!asesorObj) return;
    
    const newSelectedAsesores = selectedAsesores.includes(asesorName)
      ? selectedAsesores.filter(a => a !== asesorName)
      : [...selectedAsesores, asesorName];
    
    setSelectedAsesores(newSelectedAsesores);
    
    // Convertir nombres a IDs para enviar al backend
    const asesorIds = newSelectedAsesores.map(name => {
      const asesor = filterOptions.asesores.find(a => a.full_name === name);
      return asesor ? asesor.id : null;
    }).filter(id => id !== null);
    
    handleFilterChange('asesor', asesorIds);
  };

  const handleSelectAllAsesores = () => {
    const allAsesorNames = filterOptions.asesores
      .filter(asesor => asesor && asesor.full_name && typeof asesor.full_name === 'string')
      .map(asesor => asesor.full_name);
    setSelectedAsesores(allAsesorNames);
    
    // Enviar todos los IDs al backend
    const allAsesorIds = filterOptions.asesores
      .filter(asesor => asesor && asesor.id)
      .map(asesor => asesor.id);
    handleFilterChange('asesor', allAsesorIds);
  };

  const handleDeselectAllAsesores = () => {
    setSelectedAsesores([]);
    handleFilterChange('asesor', []);
  };

  // Funciones para manejo de centros de costo múltiples
  const handleCentroCostoToggle = (centroName) => {
    // Encontrar el centro object para obtener su ID
    const centroObj = filterOptions.centrosCosto.find(centro => centro.nombre === centroName);
    if (!centroObj) return;
    
    const newSelectedCentrosCosto = selectedCentrosCosto.includes(centroName)
      ? selectedCentrosCosto.filter(c => c !== centroName)
      : [...selectedCentrosCosto, centroName];
    
    setSelectedCentrosCosto(newSelectedCentrosCosto);
    
    // Convertir nombres a IDs para enviar al backend
    const centroIds = newSelectedCentrosCosto.map(name => {
      const centro = filterOptions.centrosCosto.find(c => c.nombre === name);
      return centro ? centro.id : null;
    }).filter(id => id !== null);
    
    handleFilterChange('centroCosto', centroIds);
  };

  const handleSelectAllCentrosCosto = () => {
    const allCentroNames = filterOptions.centrosCosto
      .filter(centro => centro && centro.nombre && typeof centro.nombre === 'string')
      .map(centro => centro.nombre);
    setSelectedCentrosCosto(allCentroNames);
    
    // Enviar todos los IDs al backend
    const allCentroIds = filterOptions.centrosCosto
      .filter(centro => centro && centro.id)
      .map(centro => centro.id);
    handleFilterChange('centroCosto', allCentroIds);
  };

  const handleDeselectAllCentrosCosto = () => {
    setSelectedCentrosCosto([]);
    handleFilterChange('centroCosto', []);
  };

  const filteredEstados = filterOptions.estados.filter(estado =>
    estado && estado.estado && typeof estado.estado === 'string' && 
    estado.estado.toLowerCase().includes(estadoSearchTerm.toLowerCase())
  );

  const filteredAsesores = filterOptions.asesores.filter(asesor =>
    asesor && asesor.full_name && typeof asesor.full_name === 'string' && 
    asesor.full_name.toLowerCase().includes(asesorSearchTerm.toLowerCase())
  );

  const filteredCentrosCosto = filterOptions.centrosCosto.filter(centro =>
    centro && centro.nombre && typeof centro.nombre === 'string' && 
    centro.nombre.toLowerCase().includes(centroCostoSearchTerm.toLowerCase())
  );

  // Cerrar dropdowns al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showEstadosDropdown && !event.target.closest('.estados-dropdown-container')) {
        setShowEstadosDropdown(false);
      }
      if (showAsesoresDropdown && !event.target.closest('.asesores-dropdown-container')) {
        setShowAsesoresDropdown(false);
      }
      if (showCentrosCostoDropdown && !event.target.closest('.centros-costo-dropdown-container')) {
        setShowCentrosCostoDropdown(false);
      }
      if (showTiposDropdown && !event.target.closest('.tipos-dropdown-container')) {
        setShowTiposDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showEstadosDropdown, showAsesoresDropdown, showCentrosCostoDropdown, showTiposDropdown]);

  const handleApplyFilters = () => {
    onFiltersChange(localFilters);
  };

  const handleClearFilters = () => {
    const clearedFilters = {
      tipoInmueble: [],
      fechaVencimiento: '',
      asesor: [],
      unidadNegocio: '',
      idCotizacion: '',
      centroCosto: [],
      estado: [],
      dateFrom: '',
      dateTo: '',
      page: 1,
      limit: 10
    };
    setLocalFilters(clearedFilters);
    setSelectedEstados([]);
    setEstadoSearchTerm('');
    setSelectedAsesores([]);
    setAsesorSearchTerm('');
    setSelectedCentrosCosto([]);
    setCentroCostoSearchTerm('');
    setSelectedTiposInmueble([]);
    setActivePreset(null);
    onFiltersChange(clearedFilters);
    onClear();
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (localFilters.tipoInmueble && Array.isArray(localFilters.tipoInmueble) && localFilters.tipoInmueble.length > 0) count++;
    if (localFilters.fechaVencimiento && localFilters.fechaVencimiento.trim()) count++;
    if (localFilters.asesor && Array.isArray(localFilters.asesor) && localFilters.asesor.length > 0) count++;
    if (localFilters.unidadNegocio && localFilters.unidadNegocio.trim()) count++;
    if (localFilters.idCotizacion && localFilters.idCotizacion.toString().trim()) count++;
    if (localFilters.centroCosto && Array.isArray(localFilters.centroCosto) && localFilters.centroCosto.length > 0) count++;
    if (localFilters.estado && localFilters.estado.length > 0) count++;
    if (localFilters.dateFrom && localFilters.dateFrom.trim()) count++;
    if (localFilters.dateTo && localFilters.dateTo.trim()) count++;
    return count;
  };

  // Presets de fechas
  const datePresets = [
    { label: 'Hoy', value: 'today' },
    { label: 'Esta semana', value: 'thisWeek' },
    { label: 'Este mes', value: 'thisMonth' },
    { label: 'Últimos 3 meses', value: 'last3Months' }
  ];

  const applyDatePreset = (preset) => {
    const today = new Date();
    let dateFrom, dateTo;

    switch (preset) {
      case 'today':
        dateFrom = dateTo = today.toISOString().split('T')[0];
        break;
      case 'thisWeek':
        // Lunes de la semana actual (día 1)
        const currentDay = today.getDay(); // 0 = domingo, 1 = lunes, etc.
        const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay; // Si es domingo, retroceder 6 días
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() + mondayOffset);
        
        // Domingo de la semana actual
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        
        dateFrom = startOfWeek.toISOString().split('T')[0];
        dateTo = endOfWeek.toISOString().split('T')[0];
        break;
      case 'thisMonth':
        // Primer día del mes actual
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        // Último día del mes actual
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        
        dateFrom = startOfMonth.toISOString().split('T')[0];
        dateTo = endOfMonth.toISOString().split('T')[0];
        break;
      case 'last3Months':
        // Primer día del mes hace 3 meses
        const threeMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 3, 1);
        // Último día del mes actual
        const endOfCurrentMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        
        dateFrom = threeMonthsAgo.toISOString().split('T')[0];
        dateTo = endOfCurrentMonth.toISOString().split('T')[0];
        break;
      default:
        return;
    }

    // Actualizar rango de fechas de vencimiento
    const updatedFilters = {
      ...localFilters,
      dateFrom,
      dateTo
    };
    
    setLocalFilters(updatedFilters);
    setActivePreset(preset);
    
    // También notificar al componente padre inmediatamente
    onFiltersChange(updatedFilters);
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div className="card-modern mb-6">
      <div className="card-body-modern">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2">
            <FiFilter className="h-5 w-5 text-lime-600" />
            <h3 className="text-lg font-semibold text-gray-900">Filtros Avanzados</h3>
            {getActiveFiltersCount() > 0 && (
              <span className="badge badge-primary">
                {getActiveFiltersCount()} filtro{getActiveFiltersCount() !== 1 ? 's' : ''} activo{getActiveFiltersCount() !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          <button
            onClick={onToggle}
            className="btn btn-ghost btn-sm"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>

        {/* Filtros */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Tipo de Inmueble - Selector múltiple */}
          <div className="tipos-dropdown-container">
            <label className="label">
              <span className="label-text flex items-center">
                <FiHome className="h-4 w-4 mr-2 text-gray-500" />
                Tipo de Inmueble
              </span>
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowTiposDropdown(prev => !prev)}
                className="w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px] flex items-center justify-between"
              >
                <span className="text-sm text-gray-700">
                  {selectedTiposInmueble.length === 0 
                    ? 'Seleccionar tipos...' 
                    : `${selectedTiposInmueble.length} tipo${selectedTiposInmueble.length !== 1 ? 's' : ''} seleccionado${selectedTiposInmueble.length !== 1 ? 's' : ''}`
                  }
                </span>
              <FiChevronDown className={`h-4 w-4 transition-transform ${showTiposDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown de tipos */}
              {showTiposDropdown && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
                {/* Opciones de seleccionar todo */}
                <div className="p-2 border-b border-gray-200 bg-gray-50">
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={handleSelectAllTipos}
                      className="px-2 py-1 text-xs bg-lime-100 text-lime-700 rounded hover:bg-lime-200 transition-colors"
                    >
                      Seleccionar todos
                    </button>
                    <button
                      type="button"
                      onClick={handleDeselectAllTipos}
                      className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                    >
                      Deseleccionar todos
                    </button>
                  </div>
                </div>

                {/* Lista de tipos */}
                <div className="max-h-40 overflow-y-auto">
                  {filterOptions.tiposInmueble.map((tipo) => (
                    <label
                      key={tipo.id}
                      className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedTiposInmueble.includes(tipo.tipo_inmueble)}
                        onChange={() => handleTipoInmuebleToggle(tipo.tipo_inmueble)}
                        className="mr-3 h-4 w-4 text-lime-600 border-gray-300 rounded focus:ring-lime-500"
                      />
                      <span className="text-sm text-gray-700">{tipo.tipo_inmueble}</span>
                    </label>
                  ))}
                </div>
              </div>
              )}
            </div>

            {/* Chips de tipos seleccionados */}
            {selectedTiposInmueble.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedTiposInmueble.slice(0, 3).map((tipo) => (
                  <span
                    key={tipo}
                    className="inline-flex items-center px-2 py-1 text-xs bg-lime-100 text-lime-800 rounded-full"
                  >
                    {tipo}
                    <button
                      type="button"
                      onClick={() => handleTipoInmuebleToggle(tipo)}
                      className="ml-1 h-3 w-3 text-lime-600 hover:text-lime-800"
                    >
                      <FiX />
                    </button>
                  </span>
                ))}
                {selectedTiposInmueble.length > 3 && (
                  <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full">
                    +{selectedTiposInmueble.length - 3} más
                  </span>
                )}
              </div>
            )}
          </div>


          {/* Asesor */}
          <div className="asesores-dropdown-container">
            <label className="label">
              <span className="label-text flex items-center">
                <FiUser className="h-4 w-4 mr-2 text-gray-500" />
                Asesor
              </span>
            </label>
            
            {/* Botón principal del selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowAsesoresDropdown(!showAsesoresDropdown)}
                className="w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px] flex items-center justify-between"
              >
                <span className="text-sm text-gray-700">
                  {selectedAsesores.length === 0 
                    ? 'Seleccionar asesores...' 
                    : `${selectedAsesores.length} asesor${selectedAsesores.length !== 1 ? 'es' : ''} seleccionado${selectedAsesores.length !== 1 ? 's' : ''}`
                  }
                </span>
                <FiChevronDown className={`h-4 w-4 transition-transform ${showAsesoresDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown de asesores */}
              {showAsesoresDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
                  {/* Buscador de asesores */}
                  <div className="p-3 border-b border-gray-200">
                    <input
                      type="text"
                      placeholder="Buscar asesor..."
                      value={asesorSearchTerm}
                      onChange={(e) => setAsesorSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    />
                  </div>

                  {/* Opciones de seleccionar todo */}
                  <div className="p-2 border-b border-gray-200 bg-gray-50">
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={handleSelectAllAsesores}
                        className="px-2 py-1 text-xs bg-lime-100 text-lime-700 rounded hover:bg-lime-200 transition-colors"
                      >
                        Seleccionar todos
                      </button>
                      <button
                        type="button"
                        onClick={handleDeselectAllAsesores}
                        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                      >
                        Deseleccionar todos
                      </button>
                    </div>
                  </div>

                  {/* Lista de asesores */}
                  <div className="max-h-40 overflow-y-auto">
                    {filteredAsesores.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">
                        No se encontraron asesores
                      </div>
                    ) : (
                      filteredAsesores.map((asesor) => (
                        <label
                          key={asesor.id}
                          className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={selectedAsesores.includes(asesor.full_name)}
                            onChange={() => handleAsesorToggle(asesor.full_name)}
                            className="mr-3 h-4 w-4 text-lime-600 border-gray-300 rounded focus:ring-lime-500"
                          />
                          <span className="text-sm text-gray-700">{asesor.full_name}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Chips de asesores seleccionados */}
            {selectedAsesores.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedAsesores.slice(0, 3).map((asesor) => (
                  <span
                    key={asesor}
                    className="inline-flex items-center px-2 py-1 text-xs bg-lime-100 text-lime-800 rounded-full"
                  >
                    {asesor}
                    <button
                      type="button"
                      onClick={() => handleAsesorToggle(asesor)}
                      className="ml-1 h-3 w-3 text-lime-600 hover:text-lime-800"
                    >
                      <FiX />
                    </button>
                  </span>
                ))}
                {selectedAsesores.length > 3 && (
                  <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full">
                    +{selectedAsesores.length - 3} más
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Unidad de Negocio */}
          <div>
            <label className="label">
              <span className="label-text flex items-center">
                <FiHome className="h-4 w-4 mr-2 text-gray-500" />
                Unidad de Negocio
              </span>
            </label>
            <select
              value={localFilters.unidadNegocio || ''}
              onChange={(e) => handleFilterChange('unidadNegocio', e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px]"
            >
              <option value="">Todas las UEN</option>
              {filterOptions.unidadesNegocio.map((uen) => (
                <option key={uen} value={uen}>
                  {uen === 'F' ? 'Fokuss' : uen === 'L' ? 'Lumen' : uen}
                </option>
              ))}
            </select>
          </div>

          {/* No Cotización (ID Original) */}
          <div>
            <label className="label">
              <span className="label-text flex items-center">
                <FiFileText className="h-4 w-4 mr-2 text-gray-500" />
                No. Cotización
              </span>
            </label>
            <input
              type="text"
              placeholder="Ej: 4762"
              value={localFilters.idCotizacion || ''}
              onChange={(e) => handleFilterChange('idCotizacion', e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px]"
            />
            <p className="text-xs text-gray-500 mt-1">Búsqueda exacta del ID original</p>
          </div>

          {/* Centro de Costo */}
          <div className="centros-costo-dropdown-container">
            <label className="label">
              <span className="label-text flex items-center">
                <FiDollarSign className="h-4 w-4 mr-2 text-gray-500" />
                Centro de Costo
              </span>
            </label>
            
            {/* Botón principal del selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCentrosCostoDropdown(!showCentrosCostoDropdown)}
                className="w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px] flex items-center justify-between"
              >
                <span className="text-sm text-gray-700">
                  {selectedCentrosCosto.length === 0 
                    ? 'Seleccionar centros...' 
                    : `${selectedCentrosCosto.length} centro${selectedCentrosCosto.length !== 1 ? 's' : ''} seleccionado${selectedCentrosCosto.length !== 1 ? 's' : ''}`
                  }
                </span>
                <FiChevronDown className={`h-4 w-4 transition-transform ${showCentrosCostoDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown de centros de costo */}
              {showCentrosCostoDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
                  {/* Buscador de centros de costo */}
                  <div className="p-3 border-b border-gray-200">
                    <input
                      type="text"
                      placeholder="Buscar centro..."
                      value={centroCostoSearchTerm}
                      onChange={(e) => setCentroCostoSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    />
                  </div>

                  {/* Opciones de seleccionar todo */}
                  <div className="p-2 border-b border-gray-200 bg-gray-50">
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={handleSelectAllCentrosCosto}
                        className="px-2 py-1 text-xs bg-lime-100 text-lime-700 rounded hover:bg-lime-200 transition-colors"
                      >
                        Seleccionar todos
                      </button>
                      <button
                        type="button"
                        onClick={handleDeselectAllCentrosCosto}
                        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                      >
                        Deseleccionar todos
                      </button>
                    </div>
                  </div>

                  {/* Lista de centros de costo */}
                  <div className="max-h-40 overflow-y-auto">
                    {filteredCentrosCosto.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">
                        No se encontraron centros
                      </div>
                    ) : (
                      filteredCentrosCosto.map((centro) => (
                        <label
                          key={centro.id}
                          className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={selectedCentrosCosto.includes(centro.nombre)}
                            onChange={() => handleCentroCostoToggle(centro.nombre)}
                            className="mr-3 h-4 w-4 text-lime-600 border-gray-300 rounded focus:ring-lime-500"
                          />
                          <span className="text-sm text-gray-700">{centro.nombre}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Chips de centros de costo seleccionados */}
            {selectedCentrosCosto.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedCentrosCosto.slice(0, 3).map((centro) => (
                  <span
                    key={centro}
                    className="inline-flex items-center px-2 py-1 text-xs bg-lime-100 text-lime-800 rounded-full"
                  >
                    {centro}
                    <button
                      type="button"
                      onClick={() => handleCentroCostoToggle(centro)}
                      className="ml-1 h-3 w-3 text-lime-600 hover:text-lime-800"
                    >
                      <FiX />
                    </button>
                  </span>
                ))}
                {selectedCentrosCosto.length > 3 && (
                  <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full">
                    +{selectedCentrosCosto.length - 3} más
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Estado - Selector Múltiple */}
          <div className="relative estados-dropdown-container">
            <label className="label">
              <span className="label-text flex items-center">
                <FiCheck className="h-4 w-4 mr-2 text-gray-500" />
                Estado
              </span>
            </label>
            
            {/* Botón principal del selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowEstadosDropdown(!showEstadosDropdown)}
                className="w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px] flex items-center justify-between"
              >
                <span className="text-sm text-gray-700">
                  {selectedEstados.length === 0 
                    ? 'Seleccionar estados...' 
                    : `${selectedEstados.length} estado${selectedEstados.length !== 1 ? 's' : ''} seleccionado${selectedEstados.length !== 1 ? 's' : ''}`
                  }
                </span>
                <FiChevronDown className={`h-4 w-4 transition-transform ${showEstadosDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown de estados */}
              {showEstadosDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
                  {/* Buscador de estados */}
                  <div className="p-3 border-b border-gray-200">
                    <input
                      type="text"
                      placeholder="Buscar estado..."
                      value={estadoSearchTerm}
                      onChange={(e) => setEstadoSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    />
                  </div>

                  {/* Opciones de seleccionar todo */}
                  <div className="p-2 border-b border-gray-200 bg-gray-50">
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={handleSelectAllEstados}
                        className="px-2 py-1 text-xs bg-lime-100 text-lime-700 rounded hover:bg-lime-200 transition-colors"
                      >
                        Seleccionar todos
                      </button>
                      <button
                        type="button"
                        onClick={handleDeselectAllEstados}
                        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                      >
                        Deseleccionar todos
                      </button>
                    </div>
                  </div>

                  {/* Lista de estados */}
                  <div className="max-h-40 overflow-y-auto">
                    {filteredEstados.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">
                        No se encontraron estados
                      </div>
                    ) : (
                      filteredEstados.map((estado) => (
                        <label
                          key={estado.id}
                          className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={selectedEstados.includes(estado.estado)}
                            onChange={() => handleEstadoToggle(estado.estado)}
                            className="mr-3 h-4 w-4 text-lime-600 border-gray-300 rounded focus:ring-lime-500"
                          />
                          <span className="text-sm text-gray-700">{estado.estado}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Chips de estados seleccionados */}
            {selectedEstados.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedEstados.slice(0, 3).map((estado) => (
                  <span
                    key={estado}
                    className="inline-flex items-center px-2 py-1 text-xs bg-lime-100 text-lime-800 rounded-full"
                  >
                    {estado}
                    <button
                      type="button"
                      onClick={() => handleEstadoToggle(estado)}
                      className="ml-1 h-3 w-3 text-lime-600 hover:text-lime-800"
                    >
                      <FiX />
                    </button>
                  </span>
                ))}
                {selectedEstados.length > 3 && (
                  <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full">
                    +{selectedEstados.length - 3} más
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Fecha de Vencimiento */}
          <div>
            <label className="label">
              <span className="label-text flex items-center">
                <FiCalendar className="h-4 w-4 mr-2 text-gray-500" />
                Fecha de Vencimiento
              </span>
            </label>
            <input
              type="date"
              value={localFilters.fechaVencimiento || ''}
              onChange={(e) => handleFilterChange('fechaVencimiento', e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px]"
            />
          </div>

          {/* Rango de fechas de creación */}
          <div className="md:col-span-2 lg:col-span-1">
            <label className="label">
              <span className="label-text flex items-center">
                <FiCalendar className="h-4 w-4 mr-2 text-gray-500" />
                Fecha de Creación
              </span>
            </label>
            <div className="space-y-2">
              <input
                type="date"
                placeholder="Fecha desde"
                value={localFilters.dateFrom || ''}
                onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px]"
              />
              <input
                type="date"
                placeholder="Fecha hasta"
                value={localFilters.dateTo || ''}
                onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px]"
              />
            </div>
          </div>
        </div>

        {/* Presets de fecha */}
        <div className="mt-4">
          <p className="text-sm text-gray-600 mb-2">Presets rápidos fecha vencimiento:</p>
          <div className="flex flex-wrap gap-2">
            {datePresets.map((preset) => (
              <button
                key={preset.value}
                onClick={() => applyDatePreset(preset.value)}
                className={`btn btn-xs transition-all duration-200 ${
                  activePreset === preset.value 
                    ? 'btn-primary shadow-md' 
                    : 'btn-outline hover:btn-primary'
                }`}
              >
                {preset.label}
                {activePreset === preset.value && (
                  <span className="ml-1">✓</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t">
          <button
            onClick={handleClearFilters}
            className="btn btn-ghost btn-sm"
            disabled={getActiveFiltersCount() === 0}
          >
            <FiX className="h-4 w-4 mr-2" />
            Limpiar Filtros
          </button>
          
          <div className="flex space-x-3">
            <button
              onClick={onToggle}
              className="btn btn-outline btn-sm"
            >
              Cancelar
            </button>
            <button
              onClick={handleApplyFilters}
              className="btn btn-primary btn-sm"
            >
              <FiFilter className="h-4 w-4 mr-2" />
              Aplicar Filtros
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
