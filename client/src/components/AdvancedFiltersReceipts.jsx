import { useState, useEffect } from 'react';
import { FiFilter, FiX, FiCalendar, FiUser, FiCheck, FiChevronDown, FiSend, FiHome } from 'react-icons/fi';

export default function AdvancedFiltersReceipts({ 
  filters, 
  onFiltersChange, 
  isVisible, 
  onToggle, 
  onClear,
  activeFiltersCount,
  filterOptions 
}) {
  const [localFilters, setLocalFilters] = useState(filters);
  const [selectedAsesores, setSelectedAsesores] = useState([]);
  const [showAsesoresDropdown, setShowAsesoresDropdown] = useState(false);
  const [asesorSearchTerm, setAsesorSearchTerm] = useState('');
  const [selectedEstados, setSelectedEstados] = useState([]);
  const [showEstadosDropdown, setShowEstadosDropdown] = useState(false);
  const [activePreset, setActivePreset] = useState(null);

  // Sincronizar filtros locales con props
  useEffect(() => {
    // Transformar unidad de negocio de vuelta a nombre legible si viene del backend
    const syncedFilters = { ...filters };
    if (syncedFilters.unidadNegocio === 'L') {
      syncedFilters.unidadNegocio = 'Lumen';
    } else if (syncedFilters.unidadNegocio === 'F') {
      syncedFilters.unidadNegocio = 'Fokuss';
    }
    setLocalFilters(syncedFilters);
    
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
    
    // Inicializar estados seleccionados desde filtros
    if (filters.estado && Array.isArray(filters.estado) && filters.estado.length > 0) {
      const estadoNames = filters.estado.map(id => {
        const estado = filterOptions.estados.find(e => e.id === id);
        return estado ? estado.nombre : null;
      }).filter(name => name !== null);
      setSelectedEstados(estadoNames);
    } else {
      setSelectedEstados([]);
    }
  }, [filters, filterOptions.asesores, filterOptions.estados]);

  const handleFilterChange = (key, value) => {
    setLocalFilters(prev => ({ ...prev, [key]: value }));
    setActivePreset(null);
  };

  const handleApplyFilters = () => {
    // Transformar unidad de negocio antes de enviar
    const filtersToSend = { ...localFilters };
    if (filtersToSend.unidadNegocio === 'Lumen') {
      filtersToSend.unidadNegocio = 'L';
    } else if (filtersToSend.unidadNegocio === 'Fokuss') {
      filtersToSend.unidadNegocio = 'F';
    }
    onFiltersChange(filtersToSend);
  };

  const handleClear = () => {
    setSelectedAsesores([]);
    setSelectedEstados([]);
    setActivePreset(null);
    onClear();
  };

  // Multi-select para Asesores
  const handleAsesorToggle = (asesorName) => {
    const asesor = filterOptions.asesores.find(a => a.full_name === asesorName);
    if (!asesor) return;

    let newSelected;
    let newAsesorIds;

    if (selectedAsesores.includes(asesorName)) {
      newSelected = selectedAsesores.filter(name => name !== asesorName);
      newAsesorIds = localFilters.asesor.filter(id => id !== asesor.id);
    } else {
      newSelected = [...selectedAsesores, asesorName];
      newAsesorIds = [...(localFilters.asesor || []), asesor.id];
    }

    setSelectedAsesores(newSelected);
    handleFilterChange('asesor', newAsesorIds);
  };

  const selectAllAsesores = () => {
    const allNames = filterOptions.asesores.map(a => a.full_name);
    const allIds = filterOptions.asesores.map(a => a.id);
    setSelectedAsesores(allNames);
    handleFilterChange('asesor', allIds);
  };

  const deselectAllAsesores = () => {
    setSelectedAsesores([]);
    handleFilterChange('asesor', []);
  };

  // Multi-select para Estados
  const handleEstadoToggle = (estadoName) => {
    const estado = filterOptions.estados.find(e => e.nombre === estadoName);
    if (!estado) return;

    let newSelected;
    let newEstadoIds;

    if (selectedEstados.includes(estadoName)) {
      newSelected = selectedEstados.filter(name => name !== estadoName);
      newEstadoIds = localFilters.estado.filter(id => id !== estado.id);
    } else {
      newSelected = [...selectedEstados, estadoName];
      newEstadoIds = [...(localFilters.estado || []), estado.id];
    }

    setSelectedEstados(newSelected);
    handleFilterChange('estado', newEstadoIds);
  };

  const selectAllEstados = () => {
    const allNames = filterOptions.estados.map(e => e.nombre);
    const allIds = filterOptions.estados.map(e => e.id);
    setSelectedEstados(allNames);
    handleFilterChange('estado', allIds);
  };

  const deselectAllEstados = () => {
    setSelectedEstados([]);
    handleFilterChange('estado', []);
  };

  // Presets de fecha
  const applyDatePreset = (preset) => {
    const today = new Date();
    let dateFrom, dateTo;

    switch (preset) {
      case 'today':
        dateFrom = dateTo = today.toISOString().split('T')[0];
        break;
      case 'thisWeek':
        const currentDay = today.getDay();
        const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() + mondayOffset);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        const actualEndOfWeek = endOfWeek > today ? today : endOfWeek;
        dateFrom = startOfWeek.toISOString().split('T')[0];
        dateTo = actualEndOfWeek.toISOString().split('T')[0];
        break;
      case 'thisMonth':
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        const actualEndOfMonth = endOfMonth > today ? today : endOfMonth;
        dateFrom = startOfMonth.toISOString().split('T')[0];
        dateTo = actualEndOfMonth.toISOString().split('T')[0];
        break;
      case 'last3Months':
        const threeMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 3, 1);
        dateFrom = threeMonthsAgo.toISOString().split('T')[0];
        dateTo = today.toISOString().split('T')[0];
        break;
      default:
        return;
    }

    const updatedFilters = {
      ...localFilters,
      dateFrom,
      dateTo
    };
    
    setLocalFilters(updatedFilters);
    setActivePreset(preset);
    
    const filtersToSend = { ...updatedFilters };
    if (filtersToSend.unidadNegocio === 'Lumen') {
      filtersToSend.unidadNegocio = 'L';
    } else if (filtersToSend.unidadNegocio === 'Fokuss') {
      filtersToSend.unidadNegocio = 'F';
    }
    onFiltersChange(filtersToSend);
  };

  const filteredAsesores = filterOptions.asesores.filter(asesor =>
    asesor.full_name.toLowerCase().includes(asesorSearchTerm.toLowerCase())
  );

  if (!isVisible) return null;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="flex items-center justify-center w-10 h-10 bg-lime-100 rounded-lg">
              <FiFilter className="h-5 w-5 text-lime-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Filtros Avanzados</h3>
              <p className="text-sm text-gray-500">
                {activeFiltersCount > 0 
                  ? `${activeFiltersCount} filtro${activeFiltersCount !== 1 ? 's' : ''} aplicado${activeFiltersCount !== 1 ? 's' : ''}`
                  : 'Ningún filtro aplicado'}
              </p>
            </div>
          </div>
          <button
            onClick={onToggle}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          {/* Asesor - Selector Múltiple */}
          <div className="asesores-dropdown-container">
            <label className="label">
              <span className="label-text flex items-center">
                <FiUser className="h-4 w-4 mr-2 text-gray-500" />
                Asesor
              </span>
            </label>
            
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
                <FiChevronDown className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${showAsesoresDropdown ? 'rotate-180' : ''}`} />
              </button>

              {showAsesoresDropdown && (
                <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg">
                  <div className="p-3 border-b border-gray-200">
                    <input
                      type="text"
                      placeholder="Buscar asesor..."
                      value={asesorSearchTerm}
                      onChange={(e) => setAsesorSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="flex gap-2 mt-2">
                      <button
                        type="button"
                        onClick={selectAllAsesores}
                        className="flex-1 px-2 py-1 text-xs text-lime-600 hover:text-lime-700 hover:bg-lime-50 rounded transition-colors"
                      >
                        Seleccionar todos
                      </button>
                      <button
                        type="button"
                        onClick={deselectAllAsesores}
                        className="flex-1 px-2 py-1 text-xs text-gray-600 hover:text-gray-700 hover:bg-gray-50 rounded transition-colors"
                      >
                        Deseleccionar todos
                      </button>
                    </div>
                  </div>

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
                Unidad de Negocio (UEN)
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
                  {uen}
                </option>
              ))}
            </select>
          </div>

          {/* Enviado a SAG */}
          <div>
            <label className="label">
              <span className="label-text flex items-center">
                <FiSend className="h-4 w-4 mr-2 text-gray-500" />
                Enviado a SAG
              </span>
            </label>
            <select
              value={localFilters.enviadoSAG || ''}
              onChange={(e) => handleFilterChange('enviadoSAG', e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px]"
            >
              <option value="">Todos</option>
              <option value="1">Sí</option>
              <option value="0">No</option>
            </select>
          </div>

          {/* Estado - Selector Múltiple */}
          <div className="estados-dropdown-container">
            <label className="label">
              <span className="label-text flex items-center">
                <FiCheck className="h-4 w-4 mr-2 text-gray-500" />
                Estado
              </span>
            </label>
            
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
                <FiChevronDown className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${showEstadosDropdown ? 'rotate-180' : ''}`} />
              </button>

              {showEstadosDropdown && (
                <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg">
                  <div className="p-3 border-b border-gray-200">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={selectAllEstados}
                        className="flex-1 px-2 py-1 text-xs text-lime-600 hover:text-lime-700 hover:bg-lime-50 rounded transition-colors"
                      >
                        Seleccionar todos
                      </button>
                      <button
                        type="button"
                        onClick={deselectAllEstados}
                        className="flex-1 px-2 py-1 text-xs text-gray-600 hover:text-gray-700 hover:bg-gray-50 rounded transition-colors"
                      >
                        Deseleccionar todos
                      </button>
                    </div>
                  </div>

                  <div className="max-h-40 overflow-y-auto">
                    {filterOptions.estados.map((estado) => (
                      <label
                        key={estado.id}
                        className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedEstados.includes(estado.nombre)}
                          onChange={() => handleEstadoToggle(estado.nombre)}
                          className="mr-3 h-4 w-4 text-lime-600 border-gray-300 rounded focus:ring-lime-500"
                        />
                        <span className="text-sm text-gray-700">{estado.nombre}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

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
        </div>

        {/* Filtro de Fechas */}
        <div className="mb-6">
          <label className="label">
            <span className="label-text flex items-center">
              <FiCalendar className="h-4 w-4 mr-2 text-gray-500" />
              Fecha de Creación
            </span>
          </label>
          
          {/* Presets de fecha */}
          <div className="flex flex-wrap gap-2 mb-4">
            {[
              { value: 'today', label: 'Hoy' },
              { value: 'thisWeek', label: 'Esta Semana' },
              { value: 'thisMonth', label: 'Este Mes' },
              { value: 'last3Months', label: 'Últimos 3 Meses' }
            ].map(preset => (
              <button
                key={preset.value}
                type="button"
                onClick={() => applyDatePreset(preset.value)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                  activePreset === preset.value
                    ? 'bg-[#CCFF26] text-black shadow-sm'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fecha Desde
              </label>
              <input
                type="date"
                value={localFilters.dateFrom || ''}
                onChange={(e) => {
                  handleFilterChange('dateFrom', e.target.value);
                  setActivePreset(null);
                }}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fecha Hasta
              </label>
              <input
                type="date"
                value={localFilters.dateTo || ''}
                onChange={(e) => {
                  handleFilterChange('dateTo', e.target.value);
                  setActivePreset(null);
                }}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500"
              />
            </div>
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex items-center justify-end gap-3 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={handleClear}
            className="px-6 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500 transition-colors"
          >
            Limpiar Filtros
          </button>
          <button
            type="button"
            onClick={handleApplyFilters}
            className="px-6 py-2.5 text-sm font-medium text-black bg-[#CCFF26] rounded-lg hover:bg-[#b8e622] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500 transition-colors shadow-sm"
          >
            Aplicar Filtros
          </button>
        </div>
      </div>
    </div>
  );
}
