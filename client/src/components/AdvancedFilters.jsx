import { useState, useEffect } from 'react';
import { FiFilter, FiX, FiCalendar, FiMapPin, FiUser, FiCheck, FiChevronDown } from 'react-icons/fi';
import { clientService } from '../services/api';

export default function AdvancedFilters({ 
  filters, 
  onFiltersChange, 
  isVisible, 
  onToggle, 
  onClear,
  activeFiltersCount 
}) {
  const [cities, setCities] = useState([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [localFilters, setLocalFilters] = useState(filters);
  const [selectedCities, setSelectedCities] = useState([]);
  const [showCitiesDropdown, setShowCitiesDropdown] = useState(false);
  const [citySearchTerm, setCitySearchTerm] = useState('');
  const [activePreset, setActivePreset] = useState(null);

  // Cargar ciudades disponibles
  useEffect(() => {
    const fetchCities = async () => {
      try {
        setLoadingCities(true);
        
        // TEMPORAL: Usar ciudades de prueba hasta resolver el problema de la API
        const testCities = [
          { id: 5036, name: 'ANGELÓPOLIS', value: 5036 },
          { id: 5045, name: 'APARTADÓ', value: 5045 },
          { id: 63001, name: 'ARMENIA', value: 63001 },
          { id: 8001, name: 'BARRANQUILLA', value: 8001 },
          { id: 5088, name: 'BELLO', value: 5088 },
          { id: 5001, name: 'MEDELLÍN', value: 5001 },
          { id: 11001, name: 'BOGOTÁ', value: 11001 },
          { id: 76001, name: 'CALI', value: 76001 },
          { id: 13001, name: 'CARTAGENA', value: 13001 },
          { id: 54001, name: 'CÚCUTA', value: 54001 }
        ];
        
        console.log('🔍 Usando ciudades de prueba:', testCities.length);
        setCities(testCities);
        setLoadingCities(false);
        return; // Salir temprano para usar datos de prueba
        
        // Código original comentado temporalmente
        const response = await clientService.getCities();
        
        // Validar que la respuesta sea un array válido
        const citiesData = Array.isArray(response.data) ? response.data : [];
        
        // Filtrar ciudades válidas y mapear para compatibilidad
        const validCities = citiesData.filter(city => 
          city && 
          typeof city === 'object' && 
          city.name && 
          typeof city.name === 'string' && 
          city.name.trim().length > 0
        ).map(city => ({
          ...city,
          value: city.id // Asegurar que tenga la propiedad value para compatibilidad
        }));
        
        setCities(validCities);
      } catch (error) {
        console.error('Error loading cities:', error);
        setCities([]);
      } finally {
        setLoadingCities(false);
      }
    };

    if (isVisible) {
      fetchCities();
    }
  }, [isVisible]);

  // Sincronizar filtros locales con props
  useEffect(() => {
    setLocalFilters(filters);
    // Inicializar ciudades seleccionadas desde filtros
    if (filters.ciudad && cities.length > 0) {
      const cityIds = filters.ciudad.split(',').map(c => parseInt(c.trim())).filter(id => !isNaN(id));
      // Convertir IDs a nombres para la UI
      const cityNames = cityIds.map(id => {
        const city = cities.find(c => c.id === id);
        return city ? city.name : null;
      }).filter(name => name !== null);
      setSelectedCities(cityNames);
    } else {
      setSelectedCities([]);
    }
  }, [filters, cities]);

  const handleFilterChange = (key, value) => {
    // Si se cambian las fechas manualmente, desactivar preset
    if (key === 'dateFrom' || key === 'dateTo') {
      setActivePreset(null);
    }
    
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
  };

  // Funciones para manejo de ciudades múltiples
  const handleCityToggle = (cityName) => {
    // Encontrar el city object para obtener su ID
    const cityObj = cities.find(city => city.name === cityName);
    if (!cityObj) return;
    
    const newSelectedCities = selectedCities.includes(cityName)
      ? selectedCities.filter(c => c !== cityName)
      : [...selectedCities, cityName];
    
    setSelectedCities(newSelectedCities);
    
    // Enviar los IDs al backend, no los nombres
    const cityIds = newSelectedCities.map(name => {
      const city = cities.find(c => c.name === name);
      return city ? city.id : null;
    }).filter(id => id !== null);
    
    handleFilterChange('ciudad', cityIds.join(','));
  };

  const handleSelectAllCities = () => {
    const allCityNames = cities
      .filter(city => city && city.name && typeof city.name === 'string')
      .map(city => city.name);
    setSelectedCities(allCityNames);
    
    // Enviar todos los IDs al backend
    const allCityIds = cities
      .filter(city => city && city.id)
      .map(city => city.id);
    handleFilterChange('ciudad', allCityIds.join(','));
  };

  const handleDeselectAllCities = () => {
    setSelectedCities([]);
    handleFilterChange('ciudad', '');
  };

  const filteredCities = cities.filter(city =>
    city && city.name && typeof city.name === 'string' && 
    city.name.toLowerCase().includes(citySearchTerm.toLowerCase())
  );

  // Cerrar dropdown al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showCitiesDropdown && !event.target.closest('.cities-dropdown-container')) {
        setShowCitiesDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showCitiesDropdown]);

  const handleApplyFilters = () => {
    onFiltersChange(localFilters);
  };

  const handleClearFilters = () => {
    const clearedFilters = {
      ciudad: '',
      naturaleza: '',
      estado: '',
      dateFrom: '',
      dateTo: ''
    };
    setLocalFilters(clearedFilters);
    setSelectedCities([]);
    setCitySearchTerm('');
    setActivePreset(null);
    onFiltersChange(clearedFilters);
    onClear();
  };

  const getActiveFiltersCount = () => {
    return Object.values(localFilters).filter(value => value && value.trim()).length;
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
        
        // Domingo de la semana actual o fecha actual si estamos en medio de la semana
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        const actualEndOfWeek = endOfWeek > today ? today : endOfWeek;
        
        dateFrom = startOfWeek.toISOString().split('T')[0];
        dateTo = actualEndOfWeek.toISOString().split('T')[0];
        break;
      case 'thisMonth':
        // Primer día del mes actual
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        // Último día del mes actual o fecha actual si estamos en medio del mes
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        const actualEndOfMonth = endOfMonth > today ? today : endOfMonth;
        
        dateFrom = startOfMonth.toISOString().split('T')[0];
        dateTo = actualEndOfMonth.toISOString().split('T')[0];
        break;
      case 'last3Months':
        // Primer día del mes hace 3 meses
        const threeMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 3, 1);
        dateFrom = threeMonthsAgo.toISOString().split('T')[0];
        dateTo = today.toISOString().split('T')[0];
        break;
      default:
        return;
    }

    // Actualizar ambos campos simultáneamente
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
    return (
      <div className="mb-4">
        <button
          onClick={onToggle}
          className={`btn btn-outline btn-sm flex items-center space-x-2 ${
            activeFiltersCount > 0 ? 'btn-primary' : ''
          }`}
        >
          <FiFilter className="h-4 w-4" />
          <span>Filtros Avanzados</span>
          {activeFiltersCount > 0 && (
            <span className="badge badge-sm badge-primary ml-1">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>
    );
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
          {/* Ciudad - Selector Múltiple */}
          <div className="relative cities-dropdown-container">
            <label className="label">
              <span className="label-text flex items-center">
                <FiMapPin className="h-4 w-4 mr-2 text-gray-500" />
                Ciudad
              </span>
            </label>
            
            {/* Botón principal del selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCitiesDropdown(!showCitiesDropdown)}
                className="w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px] flex items-center justify-between"
                disabled={loadingCities}
              >
                <span className="text-sm text-gray-700">
                  {selectedCities.length === 0 
                    ? 'Seleccionar ciudades...' 
                    : `${selectedCities.length} ciudad${selectedCities.length !== 1 ? 'es' : ''} seleccionada${selectedCities.length !== 1 ? 's' : ''}`
                  }
                </span>
                <FiChevronDown className={`h-4 w-4 transition-transform ${showCitiesDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown de ciudades */}
              {showCitiesDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
                  {/* Buscador de ciudades */}
                  <div className="p-3 border-b border-gray-200">
                    <input
                      type="text"
                      placeholder="Buscar ciudad..."
                      value={citySearchTerm}
                      onChange={(e) => setCitySearchTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    />
                  </div>

                  {/* Opciones de seleccionar todo */}
                  <div className="p-2 border-b border-gray-200 bg-gray-50">
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={handleSelectAllCities}
                        className="px-2 py-1 text-xs bg-lime-100 text-lime-700 rounded hover:bg-lime-200 transition-colors"
                      >
                        Seleccionar todas
                      </button>
                      <button
                        type="button"
                        onClick={handleDeselectAllCities}
                        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                      >
                        Deseleccionar todas
                      </button>
                    </div>
                  </div>

                  {/* Lista de ciudades */}
                  <div className="max-h-40 overflow-y-auto">
                    {loadingCities ? (
                      <div className="p-4 text-center text-gray-500">
                        Cargando ciudades...
                      </div>
                    ) : filteredCities.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">
                        No se encontraron ciudades
                      </div>
                    ) : (
                      filteredCities.map((city) => (
                        <label
                          key={city.value}
                          className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={selectedCities.includes(city.name)}
                            onChange={() => handleCityToggle(city.name)}
                            className="mr-3 h-4 w-4 text-lime-600 border-gray-300 rounded focus:ring-lime-500"
                          />
                          <span className="text-sm text-gray-700">{city.name}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Chips de ciudades seleccionadas */}
            {selectedCities.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedCities.slice(0, 3).map((city) => (
                  <span
                    key={city}
                    className="inline-flex items-center px-2 py-1 text-xs bg-lime-100 text-lime-800 rounded-full"
                  >
                    {city}
                    <button
                      type="button"
                      onClick={() => handleCityToggle(city)}
                      className="ml-1 h-3 w-3 text-lime-600 hover:text-lime-800"
                    >
                      <FiX />
                    </button>
                  </span>
                ))}
                {selectedCities.length > 3 && (
                  <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full">
                    +{selectedCities.length - 3} más
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Naturaleza */}
          <div>
            <label className="label">
              <span className="label-text flex items-center">
                <FiUser className="h-4 w-4 mr-2 text-gray-500" />
                Naturaleza
              </span>
            </label>
            <select
              value={localFilters.naturaleza || ''}
              onChange={(e) => handleFilterChange('naturaleza', e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px]"
            >
              <option value="">Todas</option>
              <option value="natural">Persona Natural</option>
              <option value="juridica">Persona Jurídica</option>
            </select>
          </div>

          {/* Estado */}
          <div>
            <label className="label">
              <span className="label-text flex items-center">
                <FiCheck className="h-4 w-4 mr-2 text-gray-500" />
                Estado
              </span>
            </label>
            <select
              value={localFilters.estado || ''}
              onChange={(e) => handleFilterChange('estado', e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 min-h-[48px]"
            >
              <option value="">Todos</option>
              <option value="activo">Activos</option>
              <option value="inactivo">Inactivos</option>
            </select>
          </div>

          {/* Rango de fechas */}
          <div className="md:col-span-2 lg:col-span-1">
            <label className="label">
              <span className="label-text flex items-center">
                <FiCalendar className="h-4 w-4 mr-2 text-gray-500" />
                Fecha de Registro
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
