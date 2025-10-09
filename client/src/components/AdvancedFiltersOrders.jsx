import { useState, useEffect } from 'react';
import { FiFilter, FiX, FiCalendar, FiUser, FiHome, FiDollarSign, FiCheck, FiChevronDown, FiSend, FiFileText } from 'react-icons/fi';

export default function AdvancedFiltersOrders({ 
  filters, 
  onFiltersChange, 
  isVisible, 
  onToggle, 
  onClear,
  activeFiltersCount,
  filterOptions 
}) {
  const [localFilters, setLocalFilters] = useState(filters);
  const [selectedClientes, setSelectedClientes] = useState([]);
  const [showClientesDropdown, setShowClientesDropdown] = useState(false);
  const [clienteSearchTerm, setClienteSearchTerm] = useState('');
  const [selectedAsesores, setSelectedAsesores] = useState([]);
  const [showAsesoresDropdown, setShowAsesoresDropdown] = useState(false);
  const [asesorSearchTerm, setAsesorSearchTerm] = useState('');
  const [selectedCentrosCosto, setSelectedCentrosCosto] = useState([]);
  const [showCentrosCostoDropdown, setShowCentrosCostoDropdown] = useState(false);
  const [centroCostoSearchTerm, setCentroCostoSearchTerm] = useState('');
  const [selectedEstadosSAG, setSelectedEstadosSAG] = useState([]);
  const [showEstadosSAGDropdown, setShowEstadosSAGDropdown] = useState(false);
  const [estadoSAGSearchTerm, setEstadoSAGSearchTerm] = useState('');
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
    
    // Inicializar clientes seleccionados desde filtros
    if (filters.cliente && Array.isArray(filters.cliente) && filters.cliente.length > 0) {
      const clienteNames = filters.cliente.map(id => {
        const cliente = filterOptions.clientes.find(c => c.id === id);
        return cliente ? cliente.nombre : null;
      }).filter(name => name !== null);
      setSelectedClientes(clienteNames);
    } else {
      setSelectedClientes([]);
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
    
    // Inicializar estados SAG seleccionados desde filtros
    if (filters.estadoSAG && Array.isArray(filters.estadoSAG) && filters.estadoSAG.length > 0) {
      setSelectedEstadosSAG(filters.estadoSAG);
    } else {
      setSelectedEstadosSAG([]);
    }
  }, [filters, filterOptions.clientes, filterOptions.asesores, filterOptions.centrosCosto]);

  const handleFilterChange = (key, value) => {
    // Si se cambian las fechas manualmente, desactivar preset
    if (key === 'dateFrom' || key === 'dateTo') {
      setActivePreset(null);
    }
    
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
  };

  // Funciones para manejo de clientes múltiples
  const handleClienteToggle = (clienteName) => {
    const clienteObj = filterOptions.clientes.find(cliente => cliente.nombre === clienteName);
    if (!clienteObj) return;
    
    const newSelectedClientes = selectedClientes.includes(clienteName)
      ? selectedClientes.filter(c => c !== clienteName)
      : [...selectedClientes, clienteName];
    
    setSelectedClientes(newSelectedClientes);
    
    const clienteIds = newSelectedClientes.map(name => {
      const cliente = filterOptions.clientes.find(c => c.nombre === name);
      return cliente ? cliente.id : null;
    }).filter(id => id !== null);
    
    handleFilterChange('cliente', clienteIds);
  };

  const handleSelectAllClientes = () => {
    const allClienteNames = filterOptions.clientes
      .filter(cliente => cliente && cliente.nombre && typeof cliente.nombre === 'string')
      .map(cliente => cliente.nombre);
    setSelectedClientes(allClienteNames);
    
    const allClienteIds = filterOptions.clientes
      .filter(cliente => cliente && cliente.id)
      .map(cliente => cliente.id);
    handleFilterChange('cliente', allClienteIds);
  };

  const handleDeselectAllClientes = () => {
    setSelectedClientes([]);
    handleFilterChange('cliente', []);
  };

  // Funciones para manejo de asesores múltiples
  const handleAsesorToggle = (asesorName) => {
    const asesorObj = filterOptions.asesores.find(asesor => asesor.full_name === asesorName);
    if (!asesorObj) return;
    
    const newSelectedAsesores = selectedAsesores.includes(asesorName)
      ? selectedAsesores.filter(a => a !== asesorName)
      : [...selectedAsesores, asesorName];
    
    setSelectedAsesores(newSelectedAsesores);
    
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
    const centroObj = filterOptions.centrosCosto.find(centro => centro.nombre === centroName);
    if (!centroObj) return;
    
    const newSelectedCentrosCosto = selectedCentrosCosto.includes(centroName)
      ? selectedCentrosCosto.filter(c => c !== centroName)
      : [...selectedCentrosCosto, centroName];
    
    setSelectedCentrosCosto(newSelectedCentrosCosto);
    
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
    
    const allCentroIds = filterOptions.centrosCosto
      .filter(centro => centro && centro.id)
      .map(centro => centro.id);
    handleFilterChange('centroCosto', allCentroIds);
  };

  const handleDeselectAllCentrosCosto = () => {
    setSelectedCentrosCosto([]);
    handleFilterChange('centroCosto', []);
  };

  // Funciones para manejo de estados SAG múltiples
  const handleEstadoSAGToggle = (estadoSAG) => {
    const newSelectedEstadosSAG = selectedEstadosSAG.includes(estadoSAG)
      ? selectedEstadosSAG.filter(e => e !== estadoSAG)
      : [...selectedEstadosSAG, estadoSAG];
    
    setSelectedEstadosSAG(newSelectedEstadosSAG);
    handleFilterChange('estadoSAG', newSelectedEstadosSAG);
  };

  const handleSelectAllEstadosSAG = () => {
    const allEstadosSAG = filterOptions.estadosSAG || [];
    setSelectedEstadosSAG(allEstadosSAG);
    handleFilterChange('estadoSAG', allEstadosSAG);
  };

  const handleDeselectAllEstadosSAG = () => {
    setSelectedEstadosSAG([]);
    handleFilterChange('estadoSAG', []);
  };

  const filteredClientes = filterOptions.clientes.filter(cliente =>
    cliente && cliente.nombre && typeof cliente.nombre === 'string' && 
    cliente.nombre.toLowerCase().includes(clienteSearchTerm.toLowerCase())
  );

  const filteredAsesores = filterOptions.asesores.filter(asesor =>
    asesor && asesor.full_name && typeof asesor.full_name === 'string' && 
    asesor.full_name.toLowerCase().includes(asesorSearchTerm.toLowerCase())
  );

  const filteredCentrosCosto = filterOptions.centrosCosto.filter(centro =>
    centro && centro.nombre && typeof centro.nombre === 'string' && 
    centro.nombre.toLowerCase().includes(centroCostoSearchTerm.toLowerCase())
  );

  const filteredEstadosSAG = (filterOptions.estadosSAG || []).filter(estado =>
    estado && typeof estado === 'string' && 
    estado.toLowerCase().includes(estadoSAGSearchTerm.toLowerCase())
  );

  // Cerrar dropdowns al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showClientesDropdown && !event.target.closest('.clientes-dropdown-container')) {
        setShowClientesDropdown(false);
      }
      if (showAsesoresDropdown && !event.target.closest('.asesores-dropdown-container')) {
        setShowAsesoresDropdown(false);
      }
      if (showCentrosCostoDropdown && !event.target.closest('.centros-costo-dropdown-container')) {
        setShowCentrosCostoDropdown(false);
      }
      if (showEstadosSAGDropdown && !event.target.closest('.estados-sag-dropdown-container')) {
        setShowEstadosSAGDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showClientesDropdown, showAsesoresDropdown, showCentrosCostoDropdown, showEstadosSAGDropdown]);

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

  const handleClearFilters = () => {
    const clearedFilters = {
      cliente: [],
      asesor: [],
      unidadNegocio: '',
      noPedido: '',
      centroCosto: [],
      enviadoSAG: '',
      estadoSAG: [],
      dateFrom: '',
      dateTo: '',
      page: 1,
      limit: 10
    };
    setLocalFilters(clearedFilters);
    setSelectedClientes([]);
    setClienteSearchTerm('');
    setSelectedAsesores([]);
    setAsesorSearchTerm('');
    setSelectedCentrosCosto([]);
    setCentroCostoSearchTerm('');
    setSelectedEstadosSAG([]);
    setEstadoSAGSearchTerm('');
    setActivePreset(null);
    onFiltersChange(clearedFilters);
    onClear();
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (localFilters.cliente && Array.isArray(localFilters.cliente) && localFilters.cliente.length > 0) count++;
    if (localFilters.asesor && Array.isArray(localFilters.asesor) && localFilters.asesor.length > 0) count++;
    if (localFilters.unidadNegocio && localFilters.unidadNegocio.trim()) count++;
    if (localFilters.noPedido && localFilters.noPedido.toString().trim()) count++;
    if (localFilters.centroCosto && Array.isArray(localFilters.centroCosto) && localFilters.centroCosto.length > 0) count++;
    if (localFilters.enviadoSAG && localFilters.enviadoSAG.toString().trim()) count++;
    if (localFilters.estadoSAG && Array.isArray(localFilters.estadoSAG) && localFilters.estadoSAG.length > 0) count++;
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
    
    // Transformar unidad de negocio antes de enviar
    const filtersToSend = { ...updatedFilters };
    if (filtersToSend.unidadNegocio === 'Lumen') {
      filtersToSend.unidadNegocio = 'L';
    } else if (filtersToSend.unidadNegocio === 'Fokuss') {
      filtersToSend.unidadNegocio = 'F';
    }
    onFiltersChange(filtersToSend);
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
          {/* Cliente - Selector Múltiple */}
          <div className="clientes-dropdown-container">
            <label className="label">
              <span className="label-text flex items-center">
                <FiUser className="h-4 w-4 mr-2 text-gray-500" />
                Cliente
              </span>
            </label>
            
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowClientesDropdown(!showClientesDropdown)}
                className="w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px] flex items-center justify-between"
              >
                <span className="text-sm text-gray-700">
                  {selectedClientes.length === 0 
                    ? 'Seleccionar clientes...' 
                    : `${selectedClientes.length} cliente${selectedClientes.length !== 1 ? 's' : ''} seleccionado${selectedClientes.length !== 1 ? 's' : ''}`
                  }
                </span>
                <FiChevronDown className={`h-4 w-4 transition-transform ${showClientesDropdown ? 'rotate-180' : ''}`} />
              </button>

              {showClientesDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
                  <div className="p-3 border-b border-gray-200">
                    <input
                      type="text"
                      placeholder="Buscar cliente..."
                      value={clienteSearchTerm}
                      onChange={(e) => setClienteSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    />
                  </div>

                  <div className="p-2 border-b border-gray-200 bg-gray-50">
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={handleSelectAllClientes}
                        className="px-2 py-1 text-xs bg-lime-100 text-lime-700 rounded hover:bg-lime-200 transition-colors"
                      >
                        Seleccionar todos
                      </button>
                      <button
                        type="button"
                        onClick={handleDeselectAllClientes}
                        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                      >
                        Deseleccionar todos
                      </button>
                    </div>
                  </div>

                  <div className="max-h-40 overflow-y-auto">
                    {filteredClientes.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">
                        No se encontraron clientes
                      </div>
                    ) : (
                      filteredClientes.map((cliente) => (
                        <label
                          key={cliente.id}
                          className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={selectedClientes.includes(cliente.nombre)}
                            onChange={() => handleClienteToggle(cliente.nombre)}
                            className="mr-3 h-4 w-4 text-lime-600 border-gray-300 rounded focus:ring-lime-500"
                          />
                          <span className="text-sm text-gray-700">{cliente.nombre}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {selectedClientes.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedClientes.slice(0, 3).map((cliente) => (
                  <span
                    key={cliente}
                    className="inline-flex items-center px-2 py-1 text-xs bg-lime-100 text-lime-800 rounded-full"
                  >
                    {cliente}
                    <button
                      type="button"
                      onClick={() => handleClienteToggle(cliente)}
                      className="ml-1 h-3 w-3 text-lime-600 hover:text-lime-800"
                    >
                      <FiX />
                    </button>
                  </span>
                ))}
                {selectedClientes.length > 3 && (
                  <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full">
                    +{selectedClientes.length - 3} más
                  </span>
                )}
              </div>
            )}
          </div>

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
                <FiChevronDown className={`h-4 w-4 transition-transform ${showAsesoresDropdown ? 'rotate-180' : ''}`} />
              </button>

              {showAsesoresDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
                  <div className="p-3 border-b border-gray-200">
                    <input
                      type="text"
                      placeholder="Buscar asesor..."
                      value={asesorSearchTerm}
                      onChange={(e) => setAsesorSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    />
                  </div>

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

          {/* No Pedido (Consecutivo) */}
          <div>
            <label className="label">
              <span className="label-text flex items-center">
                <FiFileText className="h-4 w-4 mr-2 text-gray-500" />
                No. Pedido
              </span>
            </label>
            <input
              type="text"
              placeholder="Ej: 7632"
              value={localFilters.noPedido || ''}
              onChange={(e) => handleFilterChange('noPedido', e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px]"
            />
            <p className="text-xs text-gray-500 mt-1">Búsqueda exacta del consecutivo</p>
          </div>

          {/* Centro de Costo - Selector Múltiple */}
          <div className="centros-costo-dropdown-container">
            <label className="label">
              <span className="label-text flex items-center">
                <FiDollarSign className="h-4 w-4 mr-2 text-gray-500" />
                Centro de Costo
              </span>
            </label>
            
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

              {showCentrosCostoDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
                  <div className="p-3 border-b border-gray-200">
                    <input
                      type="text"
                      placeholder="Buscar centro..."
                      value={centroCostoSearchTerm}
                      onChange={(e) => setCentroCostoSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    />
                  </div>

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

          {/* Estado SAG - Selector Múltiple */}
          <div className="estados-sag-dropdown-container">
            <label className="label">
              <span className="label-text flex items-center">
                <FiCheck className="h-4 w-4 mr-2 text-gray-500" />
                Estado SAG
              </span>
            </label>
            
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowEstadosSAGDropdown(!showEstadosSAGDropdown)}
                className="w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px] flex items-center justify-between"
              >
                <span className="text-sm text-gray-700">
                  {selectedEstadosSAG.length === 0 
                    ? 'Seleccionar estados...' 
                    : `${selectedEstadosSAG.length} estado${selectedEstadosSAG.length !== 1 ? 's' : ''} seleccionado${selectedEstadosSAG.length !== 1 ? 's' : ''}`
                  }
                </span>
                <FiChevronDown className={`h-4 w-4 transition-transform ${showEstadosSAGDropdown ? 'rotate-180' : ''}`} />
              </button>

              {showEstadosSAGDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
                  <div className="p-3 border-b border-gray-200">
                    <input
                      type="text"
                      placeholder="Buscar estado..."
                      value={estadoSAGSearchTerm}
                      onChange={(e) => setEstadoSAGSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    />
                  </div>

                  <div className="p-2 border-b border-gray-200 bg-gray-50">
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={handleSelectAllEstadosSAG}
                        className="px-2 py-1 text-xs bg-lime-100 text-lime-700 rounded hover:bg-lime-200 transition-colors"
                      >
                        Seleccionar todos
                      </button>
                      <button
                        type="button"
                        onClick={handleDeselectAllEstadosSAG}
                        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                      >
                        Deseleccionar todos
                      </button>
                    </div>
                  </div>

                  <div className="max-h-40 overflow-y-auto">
                    {filteredEstadosSAG.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">
                        No se encontraron estados
                      </div>
                    ) : (
                      filteredEstadosSAG.map((estado) => (
                        <label
                          key={estado}
                          className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={selectedEstadosSAG.includes(estado)}
                            onChange={() => handleEstadoSAGToggle(estado)}
                            className="mr-3 h-4 w-4 text-lime-600 border-gray-300 rounded focus:ring-lime-500"
                          />
                          <span className="text-sm text-gray-700">{estado}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {selectedEstadosSAG.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedEstadosSAG.slice(0, 3).map((estado) => (
                  <span
                    key={estado}
                    className="inline-flex items-center px-2 py-1 text-xs bg-lime-100 text-lime-800 rounded-full"
                  >
                    {estado}
                    <button
                      type="button"
                      onClick={() => handleEstadoSAGToggle(estado)}
                      className="ml-1 h-3 w-3 text-lime-600 hover:text-lime-800"
                    >
                      <FiX />
                    </button>
                  </span>
                ))}
                {selectedEstadosSAG.length > 3 && (
                  <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full">
                    +{selectedEstadosSAG.length - 3} más
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Rango de fechas */}
          <div className="md:col-span-2 lg:col-span-1">
            <label className="label">
              <span className="label-text flex items-center">
                <FiCalendar className="h-4 w-4 mr-2 text-gray-500" />
                Fecha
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
          <p className="text-sm text-gray-600 mb-2">Presets rápidos:</p>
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

