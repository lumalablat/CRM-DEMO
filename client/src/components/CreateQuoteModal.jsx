import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { quotesStoreService } from '../services/quotesStoreService';
import { clientService } from '../services/api';
import { sagQueryService } from '../services/sagQueryService';
import ProductForm from './ProductForm';
import NewClientModal from './NewClientModal';
import { toast } from 'react-hot-toast';
import { 
  FiX, 
  FiUser, 
  FiCalendar, 
  FiBriefcase, 
  FiMapPin, 
  FiHome,
  FiPercent,
  FiFileText,
  FiPlus,
  FiSearch,
  FiPackage,
  FiDollarSign,
  FiTrash2,
  FiEdit3,
  FiCopy
} from 'react-icons/fi';

const CreateQuoteModal = ({ isOpen, onClose, onSuccess, duplicateData = null }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [formData, setFormData] = useState({
    // Información del Cliente
    client_id: '',
    fecha_cotizacion: new Date().toLocaleDateString('es-CO'),
    fecha_vencimiento: '',
    unidad_negocio: '',
    asesor_asignado: user?.full_name || '',
    tipo_referidos: '',
    referido: '',
    centro_costo: '',
    forma_pago: '',
    tiempo_entrega: '',
    direccion_entrega: '',
    ciudad_entrega: '',
    tipo_inmueble: ''
  });

  // Estados para opciones de select
  const [options, setOptions] = useState({
    clients: [],
    tiposReferidos: [],
    referidos: [],
    centrosCosto: [],
    formasPago: [],
    ciudades: [],
    tiposInmueble: []
  });
  

  // Estados para búsquedas
  const [clientSearch, setClientSearch] = useState('');
  const [referidoSearch, setReferidoSearch] = useState('');
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [showReferidoDropdown, setShowReferidoDropdown] = useState(false);
  const [filteredClients, setFilteredClients] = useState([]);
  const [isSearchingClients, setIsSearchingClients] = useState(false);

  // Estados para el formulario de productos
  const [productos, setProductos] = useState([]);
  const [financialData, setFinancialData] = useState({
    flete: 0,
    descuentoValue: 0,
    iva: 0,
    total: 0
  });
  const [espacios, setEspacios] = useState([]);

  // Función para manejar cambios en productos
  const handleProductosChange = useCallback((nuevosProductos) => {
    setProductos(nuevosProductos);
  }, []);

  // Función para manejar cambios en datos financieros
  const handleFinancialDataChange = useCallback((data) => {
    setFinancialData(data);
  }, []);

  useEffect(() => {
    if (isOpen) {
      // Si hay datos de duplicación, cargarlos
      if (duplicateData) {
        console.log('🔄 Cargando datos de duplicación:', duplicateData);
        
        // Cargar datos del formulario
        const fechaVencimiento = new Date();
        fechaVencimiento.setDate(fechaVencimiento.getDate() + 15);
        
        setFormData({
          client_id: duplicateData.client_id || '',
          fecha_cotizacion: new Date().toLocaleDateString('es-CO'),
          fecha_vencimiento: fechaVencimiento.toISOString().split('T')[0],
          unidad_negocio: duplicateData.unidad_negocio || '',
          asesor_asignado: user?.full_name || '',
          tipo_referidos: duplicateData.tipo_referidos || '',
          referido: duplicateData.referido || '',
          centro_costo: duplicateData.centro_costo ? duplicateData.centro_costo.toString() : '',
          forma_pago: duplicateData.forma_pago ? duplicateData.forma_pago.toString() : '',
          tiempo_entrega: duplicateData.tiempo_entrega || '',
          direccion_entrega: duplicateData.direccion_entrega || '',
          ciudad_entrega: duplicateData.ciudad || '',
          tipo_inmueble: duplicateData.tipo_inmueble_id ? duplicateData.tipo_inmueble_id.toString() : ''
        });
        
        // Establecer el nombre del cliente en el campo de búsqueda si existe
        if (duplicateData.cliente_nombre) {
          setClientSearch(duplicateData.cliente_nombre);
        }
        
        // Cargar productos si existen
        if (duplicateData.products && duplicateData.products.length > 0) {
          const mappedProducts = duplicateData.products.map(product => ({
            id: Math.random().toString(36).substr(2, 9), // Nuevo ID temporal
            tipo: 'padre',
            espacio: '',
            codigo: product.codigo || '',
            descripcion: product.descripcion || '',
            cantidad: product.cantidad || 1,
            precio: product.precio || 0,
            descuento: parseFloat(product.descuento) || 0,
            subtotal: product.total || ((product.cantidad || 1) * (product.precio || 0)),
            nota: product.nota || '',
            componentes: product.componentes ? product.componentes.map(comp => ({
              id: Math.random().toString(36).substr(2, 9), // Nuevo ID temporal
              codigo: comp.codigo || '',
              descripcion: comp.descripcion || '',
              cantidad: comp.cantidad || 1,
              precio: comp.precio || 0,
              descuento: parseFloat(comp.descuento) || 0,
              subtotal: comp.total || ((comp.cantidad || 1) * (comp.precio || 0)),
              nota: comp.nota || ''
            })) : []
          }));
          setProductos(mappedProducts);
        }
        
        // Cargar datos financieros
        setFinancialData({
          flete: duplicateData.flete || 0,
          descuentoValue: duplicateData.descuento_value || 0,
          iva: duplicateData.iva || 0,
          total: duplicateData.total || 0
        });
      } else {
        // Solo reiniciar datos si no hay productos agregados (primera vez que se abre)
        if (productos.length === 0) {
          // Calcular fecha de vencimiento (15 días después)
          const fechaVencimiento = new Date();
          fechaVencimiento.setDate(fechaVencimiento.getDate() + 15);
          setFormData(prev => ({
            ...prev,
            fecha_vencimiento: fechaVencimiento.toISOString().split('T')[0]
          }));
        }
      }
      
      loadOptions();
      loadEspacios();
    } else {
      // Solo limpiar datos cuando se cierra el modal completamente
      setProductos([]);
      setFinancialData({
        flete: 0,
        descuentoValue: 0,
        iva: 0,
        total: 0
      });
      setFormData({
        client_id: '',
        fecha_cotizacion: new Date().toLocaleDateString('es-CO'),
        fecha_vencimiento: '',
        unidad_negocio: '',
        asesor_asignado: user?.full_name || '',
        tipo_referidos: '',
        referido: '',
        centro_costo: '',
        forma_pago: '',
        tiempo_entrega: '',
        direccion_entrega: '',
        ciudad_entrega: '',
        tipo_inmueble: ''
      });
      setClientSearch('');
      setReferidoSearch('');
    }
  }, [isOpen, duplicateData]);

  // Cerrar dropdowns al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.dropdown-container')) {
        setShowClientDropdown(false);
        setShowReferidoDropdown(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const loadOptions = async () => {
    try {
      // Cargar todas las opciones necesarias
      const [
        clientsRes,
        tiposReferidosRes,
        referidosRes,
        centrosCostoRes,
        formasPagoRes,
        ciudadesRes,
        tiposInmuebleRes
      ] = await Promise.all([
        quotesStoreService.getClients(),
        quotesStoreService.getTiposReferidos(),
        quotesStoreService.getReferidos(),
        quotesStoreService.getCentrosCosto(),
        quotesStoreService.getFormasPago(),
        quotesStoreService.getCiudades(),
        quotesStoreService.getTiposInmueble()
      ]);

      console.log('🔍 Debug - Opciones cargadas:', {
        clients: clientsRes.data?.length || 0,
        centrosCosto: centrosCostoRes.data?.length || 0,
        ciudades: ciudadesRes.data?.length || 0,
        formasPago: formasPagoRes.data?.length || 0,
        tiposInmueble: tiposInmuebleRes.data?.length || 0
      });

      // Debug específico para ciudades
      if (ciudadesRes.data) {
        console.log('🔍 Debug - Ciudades cargadas:', ciudadesRes.data.length);
      } else {
        console.log('❌ Debug - No se cargaron ciudades:', ciudadesRes);
      }

      // Debug específico para clientes
      if (clientsRes.data) {
        console.log('🔍 Debug - Clientes cargados:', clientsRes.data.map(c => ({ id: c.id, nombre: c.nombre, estado: c.estado })));
        
        // Verificar si hay clientes con estado diferente a 1
        const clientesInactivos = clientsRes.data.filter(c => c.estado !== 1);
        if (clientesInactivos.length > 0) {
          console.log('⚠️ Clientes inactivos encontrados:', clientesInactivos);
        }
        
        // Verificar el rango de IDs
        const ids = clientsRes.data.map(c => c.id).sort((a, b) => a - b);
        console.log('🔍 Debug - Rango de IDs:', { min: ids[0], max: ids[ids.length - 1] });
        
        const mariaClara = clientsRes.data.find(c => c.id === 531);
        if (mariaClara) {
          console.log('✅ Maria Clara encontrada:', mariaClara);
        } else {
          console.log('❌ Maria Clara (ID 531) NO encontrada en la lista');
          console.log('🔍 Debug - Buscando clientes con "Maria" en el nombre:', 
            clientsRes.data.filter(c => c.nombre.toLowerCase().includes('maria')));
        }
      }


      setOptions({
        clients: clientsRes.data || [],
        tiposReferidos: tiposReferidosRes.data || [],
        referidos: referidosRes.data || [],
        centrosCosto: centrosCostoRes.data || [],
        formasPago: formasPagoRes.data || [],
        ciudades: ciudadesRes.data || [],
        tiposInmueble: tiposInmuebleRes.data || []
      });
    } catch (error) {
      console.error('Error cargando opciones:', error);
      
      // Manejo específico de errores por tipo de opción
      if (error.response?.status === 401) {
        toast.error('Sesión expirada. Por favor, inicie sesión nuevamente.');
      } else if (error.response?.status === 500) {
        toast.error('Error del servidor. Por favor, intente nuevamente.');
      } else {
        toast.error('Error cargando opciones del formulario');
      }
      
      // Establecer valores por defecto para evitar errores
      setOptions(prev => ({
        ...prev,
        ciudades: prev.ciudades.length > 0 ? prev.ciudades : [],
        centrosCosto: prev.centrosCosto.length > 0 ? prev.centrosCosto : [],
        formasPago: prev.formasPago.length > 0 ? prev.formasPago : []
      }));
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Si se cambia tipo_referidos, limpiar referido
    if (field === 'tipo_referidos' && !value) {
      setFormData(prev => ({
        ...prev,
        referido: ''
      }));
    }
  };

  // Función para buscar clientes dinámicamente
  const searchClients = async (searchTerm) => {
    if (!searchTerm || searchTerm.length < 2) {
      setFilteredClients([]);
      return;
    }

    setIsSearchingClients(true);
    try {
      // Usar el servicio de clientes con parámetro de búsqueda
      const response = await clientService.getClients({
        search: searchTerm,
        estado: '1',
        limit: 100
      });
      setFilteredClients(response.data.data || []);
      console.log('🔍 Debug - Búsqueda de clientes:', { searchTerm, found: response.data.data?.length || 0 });
    } catch (error) {
      console.error('Error buscando clientes:', error);
      setFilteredClients([]);
    } finally {
      setIsSearchingClients(false);
    }
  };

  // Función para cargar espacios disponibles
  const loadEspacios = async () => {
    try {
      const response = await sagQueryService.getEspacios();
      setEspacios(response.data || []);
    } catch (error) {
      console.error('Error cargando espacios:', error);
      toast.error('Error cargando espacios disponibles');
    }
  };

  // Función para manejar la creación de un nuevo cliente
  const handleNewClientCreated = (newClient) => {
    console.log('✅ Nuevo cliente creado:', newClient);
    
    // Actualizar el formulario con el nuevo cliente
    setFormData(prev => ({
      ...prev,
      client_id: newClient.id
    }));
    
    // Actualizar el campo de búsqueda
    setClientSearch(newClient.nombre);
    
    // Cerrar el modal de nuevo cliente
    setShowNewClientModal(false);
    
    // Mostrar mensaje de éxito
    toast.success(`Cliente "${newClient.nombre}" creado exitosamente`);
    
    // Recargar la lista de clientes para futuras búsquedas
    loadOptions();
  };

  // Función para validar si la información del cliente está completa
  const isClientInfoComplete = () => {
    return !!(
      formData.client_id &&
      formData.fecha_vencimiento &&
      formData.unidad_negocio &&
      formData.centro_costo &&
      formData.forma_pago &&
      formData.tiempo_entrega &&
      formData.direccion_entrega &&
      formData.ciudad_entrega &&
      formData.tipo_inmueble
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validaciones básicas
    if (!formData.client_id) {
      toast.error('Debe seleccionar un cliente');
      return;
    }
    if (!formData.fecha_vencimiento) {
      toast.error('Debe especificar la fecha de vencimiento');
      return;
    }
    if (!formData.unidad_negocio) {
      toast.error('Debe seleccionar una unidad de negocio');
      return;
    }
    if (!formData.centro_costo) {
      toast.error('Debe seleccionar un centro de costos');
      return;
    }
    if (!formData.forma_pago) {
      toast.error('Debe seleccionar una forma de pago');
      return;
    }
    if (!formData.tiempo_entrega || formData.tiempo_entrega < 1 || formData.tiempo_entrega > 30) {
      toast.error('El tiempo de entrega debe ser entre 1 y 30 días');
      return;
    }
    if (!formData.direccion_entrega) {
      toast.error('Debe especificar la dirección de entrega');
      return;
    }
    if (!formData.ciudad_entrega) {
      toast.error('Debe seleccionar una ciudad de entrega');
      return;
    }
    if (!formData.tipo_inmueble) {
      toast.error('Debe seleccionar un tipo de inmueble');
      return;
    }

    try {
      setLoading(true);
      
      // Preparar datos para envío
      // Transformar productos de estructura agrupada por espacios a array plano
      const productosPlanos = productos.reduce((acc, espacio) => {
        const productosDelEspacio = espacio.productos.map(producto => ({
          // Campos principales del producto
          codigo: producto.codigo,
          descripcion: producto.descripcion,
          cantidad: parseFloat(producto.cantidad) || 1,
          precio: parseFloat(producto.precio) || 0,
          descuento: parseFloat(producto.descuento) || 0,
          nota: producto.nota || '',
          posicion: producto.posicion || 1,
          
          // Campos específicos para model_has_products
          espacio_id: espacio.espacio_id, // spaces.id del espacio seleccionado
          ka_nl_articulo: producto.ka_nl_articulo, // ka_nl_articulo del SAG
          codigo_grupo: producto.codigo_grupo, // ka_ni_grupo del SAG
          grupo: producto.grupo, // sc_detalle_grupo del SAG
          
          // Componentes (hijos)
          componentes: producto.componentes ? producto.componentes.map(componente => ({
            codigo: componente.codigo,
            descripcion: componente.descripcion,
            cantidad: parseFloat(componente.cantidad) || 1,
            precio: parseFloat(componente.precio) || 0,
            descuento: parseFloat(componente.descuento) || 0,
            nota: componente.nota || '',
            ka_nl_articulo: componente.ka_nl_articulo, // ka_nl_articulo del hijo
            codigo_grupo: componente.codigo_grupo, // ka_ni_grupo del hijo
            grupo: componente.grupo // sc_detalle_grupo del hijo
          })) : []
        }));
        return [...acc, ...productosDelEspacio];
      }, []);

      const quoteData = {
        client_id: parseInt(formData.client_id),
        fecha_vencimiento: formData.fecha_vencimiento,
        unidad_negocio: formData.unidad_negocio,
        tipo_referidos: formData.tipo_referidos ? parseInt(formData.tipo_referidos) : null,
        referido: formData.referido ? parseInt(formData.referido) : null,
        centro_costo: parseInt(formData.centro_costo),
        forma_pago: parseInt(formData.forma_pago),
        tiempo_entrega: parseInt(formData.tiempo_entrega),
        direccion_entrega: formData.direccion_entrega,
        ciudad_entrega: formData.ciudad_entrega,
        tipo_inmueble: parseInt(formData.tipo_inmueble),
        // estado se maneja en el backend
        converted_to_order: 0,
        products: productosPlanos, // Incluir productos en formato plano
        // Campos financieros - el backend calcula el descuento automáticamente desde los productos
        // descuento: financialData.descuentoValue, // Comentado porque el backend lo calcula
        financialData: financialData // Incluir todos los datos financieros
      };

      console.log('🔍 Debug Frontend - Datos a enviar:', JSON.stringify(quoteData, null, 2));
      console.log('🔍 Debug Frontend - Productos originales:', productos);
      console.log('🔍 Debug Frontend - Productos planos:', productosPlanos);

      await quotesStoreService.createQuote(quoteData);
      onSuccess();
    } catch (error) {
      console.error('Error creando cotización:', error);
      toast.error('Error creando cotización: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };


  const filteredReferidos = options.referidos.filter(referido =>
    referido.nombre.toLowerCase().includes(referidoSearch.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-7xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {duplicateData ? `Duplicar Cotización #${duplicateData.id_original || duplicateData.id}` : 'Crear Nueva Cotización'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <FiX className="h-6 w-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab(1)}
            className={`flex-1 px-4 py-3 text-sm font-medium flex items-center justify-center space-x-2 ${
              activeTab === 1
                ? 'text-lime-600 border-b-2 border-lime-600 bg-lime-50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <FiUser className="h-4 w-4" />
            <span>Información del Cliente</span>
          </button>
          <button
            onClick={() => setActiveTab(2)}
            className={`flex-1 px-4 py-3 text-sm font-medium flex items-center justify-center space-x-2 ${
              activeTab === 2
                ? 'text-lime-600 border-b-2 border-lime-600 bg-lime-50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <FiFileText className="h-4 w-4" />
            <span>Productos</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b border-lime-500"></div>
              <span className="ml-3 text-gray-600">Cargando datos...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
          <div className={activeTab === 1 ? 'block' : 'hidden'}>
            <div className="space-y-6">
              {/* Fila 1: Cliente y Fecha Cotización */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative dropdown-container">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiUser className="inline h-4 w-4 mr-2" />
                    Nombre o Razón Social *
                    <button
                      type="button"
                      onClick={() => setShowNewClientModal(true)}
                      className="ml-2 inline-flex items-center px-2 py-1 text-xs bg-green-100 text-green-700 rounded-md hover:bg-green-200 transition-colors"
                      title="Crear nuevo cliente"
                    >
                      <FiPlus className="h-3 w-3 mr-1" />
                      Nuevo
                    </button>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={clientSearch}
                      onChange={(e) => {
                        const value = e.target.value;
                        setClientSearch(value);
                        setShowClientDropdown(true);
                        searchClients(value);
                      }}
                      onFocus={() => setShowClientDropdown(true)}
                      placeholder="Buscar cliente..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    />
                    <FiSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  </div>
                  {showClientDropdown && clientSearch && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {isSearchingClients ? (
                        <div className="px-3 py-2 text-gray-500 text-sm">Buscando...</div>
                      ) : filteredClients.length > 0 ? (
                        filteredClients.map((client) => (
                          <button
                            key={client.id}
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, client_id: client.id }));
                              setClientSearch(client.nombre);
                              setShowClientDropdown(false);
                            }}
                            className="w-full px-4 py-2 text-left hover:bg-gray-100 focus:bg-gray-100"
                          >
                            {client.nombre}
                          </button>
                      ))
                      ) : (
                        <div className="px-3 py-2 text-gray-500 text-sm">No se encontraron clientes</div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiCalendar className="inline h-4 w-4 mr-2" />
                    Fecha Cotización
                  </label>
                  <input
                    type="text"
                    value={formData.fecha_cotizacion}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
                  />
                </div>
              </div>

              {/* Fila 2: Fecha Vencimiento y Unidad de Negocio */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiCalendar className="inline h-4 w-4 mr-2" />
                    Fecha Vencimiento *
                  </label>
                  <input
                    type="date"
                    value={formData.fecha_vencimiento}
                    onChange={(e) => handleInputChange('fecha_vencimiento', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiBriefcase className="inline h-4 w-4 mr-2" />
                    Unidad de Negocio *
                  </label>
                  <select
                    value={formData.unidad_negocio}
                    onChange={(e) => handleInputChange('unidad_negocio', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    required
                  >
                    <option value="">Seleccionar...</option>
                    <option value="F">Luma</option>
                    <option value="L">Lumen</option>
                  </select>
                </div>
              </div>

              {/* Fila 3: Asesor y Tipo Referidos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiUser className="inline h-4 w-4 mr-2" />
                    Asesor Asignado
                  </label>
                  <input
                    type="text"
                    value={formData.asesor_asignado}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiUser className="inline h-4 w-4 mr-2" />
                    Tipo Referidos
                  </label>
                  <select
                    value={formData.tipo_referidos}
                    onChange={(e) => handleInputChange('tipo_referidos', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                  >
                    <option value="">Seleccionar...</option>
                    {options.tiposReferidos.map((tipo) => (
                      <option key={tipo.id} value={tipo.id}>
                        {tipo.tipo}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Fila 4: Referido */}
              <div className="grid grid-cols-1 gap-4">
                <div className="relative dropdown-container">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiUser className="inline h-4 w-4 mr-2" />
                    Referido
                    {formData.tipo_referidos && (
                      <button
                        type="button"
                        className="ml-2 inline-flex items-center px-2 py-1 text-xs bg-green-100 text-green-700 rounded-md hover:bg-green-200"
                      >
                        <FiPlus className="h-3 w-3 mr-1" />
                        Agregar
                      </button>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={referidoSearch}
                      onChange={(e) => {
                        setReferidoSearch(e.target.value);
                        setShowReferidoDropdown(true);
                      }}
                      onFocus={() => setShowReferidoDropdown(true)}
                      placeholder="Buscar referido..."
                      disabled={!formData.tipo_referidos}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 disabled:bg-gray-100 disabled:text-gray-500"
                    />
                    <FiSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  </div>
                  {showReferidoDropdown && referidoSearch && formData.tipo_referidos && filteredReferidos.length > 0 && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {filteredReferidos.map((referido) => (
                        <button
                          key={referido.id}
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({ ...prev, referido: referido.id }));
                            setReferidoSearch(referido.nombre);
                            setShowReferidoDropdown(false);
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-gray-100 focus:bg-gray-100"
                        >
                          {referido.nombre}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Fila 5: Centro de Costos y Forma de Pago */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiBriefcase className="inline h-4 w-4 mr-2" />
                    Centro de Costos *
                  </label>
                  <select
                    value={formData.centro_costo}
                    onChange={(e) => handleInputChange('centro_costo', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    required
                  >
                    <option value="">Seleccionar...</option>
                    {options.centrosCosto.map((centro) => (
                      <option key={centro.id} value={centro.id}>
                        {centro.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiFileText className="inline h-4 w-4 mr-2" />
                    Forma de Pago *
                  </label>
                  <select
                    value={formData.forma_pago}
                    onChange={(e) => handleInputChange('forma_pago', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    required
                  >
                    <option value="">Seleccionar...</option>
                    {options.formasPago.map((forma) => (
                      <option key={forma.id} value={forma.id}>
                        {forma.forma_pago}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Fila 6: Tiempo de Entrega y Dirección */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiCalendar className="inline h-4 w-4 mr-2" />
                    Tiempo de Entrega (#Días) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={formData.tiempo_entrega}
                    onChange={(e) => handleInputChange('tiempo_entrega', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiMapPin className="inline h-4 w-4 mr-2" />
                    Dirección de Entrega *
                  </label>
                  <input
                    type="text"
                    value={formData.direccion_entrega}
                    onChange={(e) => handleInputChange('direccion_entrega', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    required
                  />
                </div>
              </div>

              {/* Fila 7: Ciudad y Tipo Inmueble */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiMapPin className="inline h-4 w-4 mr-2" />
                    Ciudad de Entrega *
                  </label>
                  <select
                    value={formData.ciudad_entrega}
                    onChange={(e) => handleInputChange('ciudad_entrega', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    required
                  >
                    <option value="">Seleccionar...</option>
                    {options.ciudades.length > 0 ? (
                      options.ciudades.map((ciudad) => (
                        <option key={ciudad.id} value={ciudad.name}>
                          {ciudad.name}
                        </option>
                      ))
                    ) : (
                      <option value="" disabled>No hay ciudades disponibles</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiHome className="inline h-4 w-4 mr-2" />
                    Tipo Inmueble *
                  </label>
                  <select
                    value={formData.tipo_inmueble}
                    onChange={(e) => handleInputChange('tipo_inmueble', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    required
                  >
                    <option value="">Seleccionar...</option>
                    {options.tiposInmueble.map((tipo) => (
                      <option key={tipo.id} value={tipo.id}>
                        {tipo.tipo_inmueble}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

            </div>
          </div>

          <div className={activeTab === 2 ? 'block' : 'hidden'}>
            <ProductForm 
              espacios={espacios} 
              onProductosChange={handleProductosChange}
              onFinancialDataChange={handleFinancialDataChange}
              initialProducts={productos}
              initialFinancialData={financialData}
            />
          </div>

            </form>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading || !isClientInfoComplete() || productos.length === 0}
            onClick={handleSubmit}
            className="px-4 py-2 text-sm font-medium text-white bg-lime-600 border border-transparent rounded-md hover:bg-lime-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500 disabled:opacity-50 flex items-center space-x-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b border-white"></div>
                <span>Creando...</span>
              </>
            ) : (
              <>
                {duplicateData ? <FiCopy className="h-4 w-4" /> : <FiFileText className="h-4 w-4" />}
                <span>{duplicateData ? 'Duplicar Cotización' : 'Crear Cotización'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Modal de Nuevo Cliente */}
      <NewClientModal
        isOpen={showNewClientModal}
        onClose={() => setShowNewClientModal(false)}
        onClientCreated={handleNewClientCreated}
      />
    </div>
  );
};

export default CreateQuoteModal;
