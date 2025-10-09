import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { ordersStoreService } from '../services/ordersStoreService';
import { quotesStoreService } from '../services/quotesStoreService';
import { clientService } from '../services/api';
import { sagQueryService } from '../services/sagQueryService';
import ProductForm from './ProductForm';
import { toast } from 'react-hot-toast';
import { 
  FiX, 
  FiUser, 
  FiCalendar, 
  FiBriefcase, 
  FiMapPin, 
  FiHome,
  FiFileText,
  FiPlus,
  FiSearch,
  FiEdit3,
  FiDollarSign
} from 'react-icons/fi';

const EditOrderModal = ({ isOpen, onClose, onSuccess, orderId, onViewReceipts }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingOrder, setLoadingOrder] = useState(true);
  const [consecutivo, setConsecutivo] = useState('');
  const [formData, setFormData] = useState({
    // Información del Cliente
    client_id: '',
    fecha_pedido: '',
    fecha_entrega: '',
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
  
  // Estado para datos iniciales
  const [initialFinancialDataOnce, setInitialFinancialDataOnce] = useState(null);
  
  // Estado para datos financieros actuales
  const [financialData, setFinancialData] = useState({
    flete: 0,
    descuentoValue: 0,
    iva: 0,
    total: 0
  });
  
  const financialDataRef = useRef({
    flete: 0,
    descuentoValue: 0,
    iva: 0,
    total: 0
  });
  const [espacios, setEspacios] = useState([]);

  // Cargar datos del pedido cuando se abre el modal
  useEffect(() => {
    if (isOpen && orderId) {
      loadOrderData();
      loadOptions();
      loadEspacios();
    } else if (!isOpen) {
      // Limpiar datos cuando se cierra el modal
      setProductos([]);
      setConsecutivo('');
      setInitialFinancialDataOnce(null);
      setFinancialData({
        flete: 0,
        descuentoValue: 0,
        iva: 0,
        total: 0
      });
      financialDataRef.current = {
        flete: 0,
        descuentoValue: 0,
        iva: 0,
        total: 0
      };
      setFormData({
        client_id: '',
        fecha_pedido: '',
        fecha_entrega: '',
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
  }, [isOpen, orderId]);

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

  useEffect(() => {
    if (formData.referido && options.referidos.length > 0) {
      findAndSetReferido();
    }
  }, [formData.referido, options.referidos]);

  const loadOrderData = async () => {
    try {
      setLoadingOrder(true);
      
      // Cargar datos del pedido
      const orderResponse = await ordersStoreService.getOrder(orderId);
      
      if (!orderResponse || !orderResponse.data) {
        throw new Error('Pedido no encontrado');
      }
      
      const order = orderResponse.data;
      
      // Establecer el consecutivo
      setConsecutivo(order.consecutivo || '');
      
      // Cargar productos del pedido
      const productsResponse = await ordersStoreService.getOrderProducts(orderId);
      const products = productsResponse.data || [];
      
      // Transformar unidad de negocio de código a nombre legible
      let unidadNegocioDisplay = order.unidad_negocio || '';
      if (unidadNegocioDisplay === 'F') unidadNegocioDisplay = 'Fokuss';
      if (unidadNegocioDisplay === 'L') unidadNegocioDisplay = 'Lumen';
      
      // Mapear datos del pedido al formulario
      setFormData({
        client_id: order.client_id || '',
        fecha_pedido: order.created_at ? new Date(order.created_at).toLocaleDateString('es-CO') : '',
        fecha_entrega: order.fecha_entrega || '',
        unidad_negocio: unidadNegocioDisplay,
        asesor_asignado: order.creado_por_nombre || user?.full_name || '',
        tipo_referidos: order.tipo_referidos ? order.tipo_referidos.toString() : '',
        referido: order.referido || '',
        centro_costo: order.centro_costo ? order.centro_costo.toString() : '',
        forma_pago: order.forma_pago ? order.forma_pago.toString() : '',
        tiempo_entrega: order.tiempo_entrega || '',
        direccion_entrega: order.direccion_entrega || '',
        ciudad_entrega: order.ciudad ? order.ciudad.toString() : '', // Convertir a string para coincidir con select
        tipo_inmueble: order.tipo_inmueble_id ? order.tipo_inmueble_id.toString() : ''
      });
      
      // Debug: Ver qué valores se están cargando
      console.log('📝 Datos cargados en el formulario:', {
        unidad_negocio_original: order.unidad_negocio,
        unidad_negocio_display: unidadNegocioDisplay,
        tipo_referidos: order.tipo_referidos,
        ciudad_dane_code: order.ciudad,
        ciudad_entrega_formData: order.ciudad,
        tipo_dato_ciudad: typeof order.ciudad
      });
      
      // Establecer el nombre del cliente
      if (order.cliente_nombre) {
        setClientSearch(order.cliente_nombre);
      }
      
      // Mapear productos desde la nueva estructura de model_has_products
      // Los productos ya vienen organizados por espacios
      const mappedProducts = [];
      
      products.forEach(espacio => {
        if (espacio.productos && Array.isArray(espacio.productos)) {
          espacio.productos.forEach(product => {
            mappedProducts.push({
              id: product.id,
              product_id: product.product_id,
              tipo: 'padre',
              espacio: product.espacio || espacio.espacio_nombre || '',
              espacio_id: product.espacio_id || espacio.espacio_id,
              codigo: product.codigo || '',
              descripcion: product.descripcion || '',
              cantidad: product.cantidad || 1,
              precio: product.precio || 0,
              descuento: parseFloat(product.descuento) || 0,
              subtotal: (product.cantidad || 1) * (product.precio || 0),
              nota: product.nota || '',
              posicion: product.posicion,
              componentes: product.componentes ? product.componentes.map(componente => ({
                id: componente.id,
                product_id: componente.product_id,
                codigo: componente.codigo || '',
                descripcion: componente.descripcion || '',
                cantidad: componente.cantidad || 1,
                precio: componente.precio || 0,
                descuento: parseFloat(componente.descuento) || 0,
                subtotal: (componente.cantidad || 1) * (componente.precio || 0),
                nota: componente.nota || '',
                posicion: componente.posicion
              })) : []
            });
          });
        }
      });
      
      console.log('📦 [FRONTEND] Productos mapeados:', mappedProducts.length, 'productos');
      
      setProductos(mappedProducts);
      
      // Establecer datos financieros
      const initialData = {
        flete: order.flete || 0,
        descuentoValue: order.descuento_value || 0,
        iva: order.iva || 0,
        total: order.total || 0
      };
      
      setInitialFinancialDataOnce(initialData);
      setFinancialData(initialData);
      financialDataRef.current = initialData;
      
      // Buscar el cliente
      if (order.client_id) {
        try {
          const clientResponse = await clientService.getClients({
            search: '',
            estado: '1',
            limit: 1000
          });
          const client = clientResponse.data.data.find(c => c.id === order.client_id);
          if (client) {
            setClientSearch(client.nombre);
          }
        } catch (error) {
          console.error('Error cargando datos del cliente:', error);
        }
      }
      
    } catch (error) {
      console.error('Error cargando datos del pedido:', error);
      toast.error('Error cargando datos del pedido');
      setTimeout(() => {
        onClose();
      }, 2000);
    } finally {
      setLoadingOrder(false);
    }
  };

  const loadOptions = async () => {
    try {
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

      const ciudadesData = ciudadesRes.data || [];
      console.log('🏙️ Ciudades cargadas:', ciudadesData.length);
      console.log('🏙️ Primera ciudad:', ciudadesData[0]);
      console.log('🏙️ Buscando Bogotá (11001):', ciudadesData.find(c => c.id == 11001 || c.id === '11001'));
      
      setOptions({
        clients: clientsRes.data || [],
        tiposReferidos: tiposReferidosRes.data || [],
        referidos: referidosRes.data || [],
        centrosCosto: centrosCostoRes.data || [],
        formasPago: formasPagoRes.data || [],
        ciudades: ciudadesData,
        tiposInmueble: tiposInmuebleRes.data || []
      });

    } catch (error) {
      console.error('Error cargando opciones:', error);
      toast.error('Error cargando opciones del formulario');
    }
  };

  const findAndSetReferido = () => {
    if (formData.referido && options.referidos.length > 0) {
      const referido = options.referidos.find(r => r.id == formData.referido);
      if (referido) {
        setReferidoSearch(referido.nombre);
      }
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    if (field === 'tipo_referidos' && !value) {
      setFormData(prev => ({
        ...prev,
        referido: ''
      }));
    }
  };

  const searchClients = async (searchTerm) => {
    if (!searchTerm || searchTerm.length < 2) {
      setFilteredClients([]);
      return;
    }

    setIsSearchingClients(true);
    try {
      const response = await clientService.getClients({
        search: searchTerm,
        estado: '1',
        limit: 100
      });
      setFilteredClients(response.data.data || []);
    } catch (error) {
      console.error('Error buscando clientes:', error);
      setFilteredClients([]);
    } finally {
      setIsSearchingClients(false);
    }
  };

  const loadEspacios = async () => {
    try {
      const response = await sagQueryService.getEspacios();
      setEspacios(response.data || []);
    } catch (error) {
      console.error('Error cargando espacios:', error);
      toast.error('Error cargando espacios disponibles');
    }
  };

  const handleProductosChange = useCallback((nuevosProductos) => {
    setProductos(nuevosProductos);
  }, []);

  const handleFinancialDataChange = useCallback((data) => {
    setFinancialData(data);
    financialDataRef.current = data;
  }, []);

  const isClientInfoComplete = () => {
    return !!(
      formData.client_id &&
      formData.fecha_entrega &&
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
    if (!formData.fecha_entrega) {
      toast.error('Debe especificar la fecha de entrega');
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
      
      // Transformar unidad de negocio de nombre legible a código
      let unidadNegocioCode = formData.unidad_negocio;
      if (unidadNegocioCode === 'Fokuss') unidadNegocioCode = 'F';
      if (unidadNegocioCode === 'Lumen') unidadNegocioCode = 'L';
      
      const orderData = {
        client_id: parseInt(formData.client_id),
        fecha_entrega: formData.fecha_entrega,
        unidad_negocio: unidadNegocioCode,
        tipo_referidos: formData.tipo_referidos ? parseInt(formData.tipo_referidos) : null,
        referido: formData.referido ? parseInt(formData.referido) : null,
        centro_costo: parseInt(formData.centro_costo),
        forma_pago: parseInt(formData.forma_pago),
        tiempo_entrega: parseInt(formData.tiempo_entrega),
        direccion_entrega: formData.direccion_entrega,
        ciudad_entrega: formData.ciudad_entrega,
        tipo_inmueble: parseInt(formData.tipo_inmueble),
        products: productos,
        descuento: financialDataRef.current.descuentoValue,
        financialData: financialDataRef.current
      };

      await ordersStoreService.updateOrder(orderId, orderData);
      toast.success('Pedido actualizado exitosamente');
      onSuccess();
    } catch (error) {
      console.error('Error actualizando pedido:', error);
      toast.error('Error actualizando pedido: ' + (error.response?.data?.message || error.message));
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
            Editar Pedido #{consecutivo || orderId}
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
          {loadingOrder ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b border-lime-500"></div>
              <span className="ml-3 text-gray-600">Cargando datos del pedido...</span>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b border-lime-500"></div>
              <span className="ml-3 text-gray-600">Guardando cambios...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className={activeTab === 1 ? 'block' : 'hidden'}>
                <div className="space-y-6">
                  {/* Fila 1: Cliente y Fecha Pedido */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="relative dropdown-container">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiUser className="inline h-4 w-4 mr-2" />
                        Nombre o Razón Social *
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
                        Fecha Pedido
                      </label>
                      <input
                        type="text"
                        value={formData.fecha_pedido}
                        disabled
                        className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
                      />
                    </div>
                  </div>

                  {/* Fila 2: Fecha Entrega y Unidad de Negocio */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiCalendar className="inline h-4 w-4 mr-2" />
                        Fecha Entrega *
                      </label>
                      <input
                        type="date"
                        value={formData.fecha_entrega}
                        onChange={(e) => handleInputChange('fecha_entrega', e.target.value)}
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
                        <option value="Fokuss">Fokuss</option>
                        <option value="Lumen">Lumen</option>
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
                            <option key={ciudad.id} value={ciudad.id.toString()}>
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
                  initialFinancialData={initialFinancialDataOnce || { flete: 0, descuentoValue: 0, iva: 0, total: 0 }}
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200">
          {/* Botón Recibos de Caja a la izquierda */}
          <button
            type="button"
            onClick={onViewReceipts}
            className="px-4 py-2 text-sm font-medium text-green-700 bg-green-50 border border-green-300 rounded-md hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 flex items-center space-x-2"
          >
            <FiDollarSign className="h-4 w-4" />
            <span>Recibos de Caja</span>
          </button>

          {/* Botones de acción a la derecha */}
          <div className="flex space-x-3">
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
              disabled={loading || loadingOrder || !isClientInfoComplete() || productos.length === 0}
              onClick={handleSubmit}
              className="px-4 py-2 text-sm font-medium text-white bg-lime-600 border border-transparent rounded-md hover:bg-lime-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500 disabled:opacity-50 flex items-center space-x-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b border-white"></div>
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <FiEdit3 className="h-4 w-4" />
                  <span>Actualizar Pedido</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditOrderModal;

