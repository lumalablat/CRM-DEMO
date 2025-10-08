import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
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
  FiPercent,
  FiFileText,
  FiPlus,
  FiSearch,
  FiPackage,
  FiDollarSign,
  FiTrash2,
  FiEdit3
} from 'react-icons/fi';

// Función para formatear moneda en formato colombiano
function formatCurrencyColombian(amount) {
  // Convertir a número si es string
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  // Verificar que sea un número válido
  if (isNaN(numericAmount)) {
    return '0,00';
  }
  
  // Formatear con separadores estadounidenses primero
  const formatted = numericAmount.toLocaleString('en-US', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  });
  // Convertir a formato colombiano: punto para miles, coma para decimales
  return formatted.replace(/,/g, '|').replace(/\./g, ',').replace(/\|/g, '.');
}

const EditQuoteModal = ({ isOpen, onClose, onSuccess, quoteId }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [formData, setFormData] = useState({
    // Información del Cliente
    client_id: '',
    fecha_cotizacion: '',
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

  // Estados para versionamiento
  const [versions, setVersions] = useState([]);
  const [currentVersion, setCurrentVersion] = useState(1);
  const [selectedVersionId, setSelectedVersionId] = useState(null);
  const [originQuoteId, setOriginQuoteId] = useState(null);
  const [displayQuoteId, setDisplayQuoteId] = useState(quoteId); // ID a mostrar al usuario (siempre el original)

  // Estados para el formulario de productos
  const [productos, setProductos] = useState([]);
  
  // Estado para datos iniciales (SOLO se establece una vez al cargar)
  const [initialFinancialDataOnce, setInitialFinancialDataOnce] = useState(null);
  
  // Estado para datos financieros actuales (cambia constantemente con cálculos)
  const [financialData, setFinancialData] = useState({
    flete: 0,
    descuentoValue: 0,
    iva: 0,
    total: 0
  });
  
  // Ref para guardar financialData de forma segura (evita problemas de timing con useState)
  const financialDataRef = useRef({
    flete: 0,
    descuentoValue: 0,
    iva: 0,
    total: 0
  });
  const [espacios, setEspacios] = useState([]);

  // Cargar datos de la cotización cuando se abre el modal
  useEffect(() => {
    if (isOpen && quoteId) {
      loadQuoteData();
      loadOptions();
      loadEspacios();
      loadVersionHistory(); // Cargar historial de versiones
    } else if (!isOpen) {
      // Limpiar datos cuando se cierra el modal
      setProductos([]);
      setInitialFinancialDataOnce(null); // Limpiar datos iniciales
      setFinancialData({
        flete: 0,
        descuentoValue: 0,
        iva: 0,
        total: 0
      });
      // También limpiar la ref
      financialDataRef.current = {
        flete: 0,
        descuentoValue: 0,
        iva: 0,
        total: 0
      };
      setFormData({
        client_id: '',
        fecha_cotizacion: '',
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
  }, [isOpen, quoteId]);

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

  // useEffect para buscar el referido cuando estén disponibles los datos
  useEffect(() => {
    if (formData.referido && options.referidos.length > 0) {
      findAndSetReferido();
    }
  }, [formData.referido, options.referidos]);

  // Función para cargar el historial de versiones
  const loadVersionHistory = async () => {
    try {
      console.log('📚 Cargando historial de versiones para cotización:', quoteId);
      const response = await fetch(`/api/quotes-store/${quoteId}/versions`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Error al cargar historial de versiones');
      }
      
      const data = await response.json();
      
      if (data.success) {
        setVersions(data.data.versions || []);
        setCurrentVersion(data.data.currentVersion || 1);
        setOriginQuoteId(data.data.originQuoteId);
        setSelectedVersionId(quoteId);
        console.log('✅ Historial cargado:', data.data.versions.length, 'versiones');
      }
    } catch (error) {
      console.error('Error cargando historial de versiones:', error);
      // No mostrar error al usuario, solo registrar en consola
    }
  };

  // Función para cargar una versión específica
  const loadSpecificVersion = async (versionId) => {
    try {
      setLoadingQuote(true);
      console.log('📄 Cargando versión específica:', versionId);
      
      // Cargar datos de esa versión
      const quoteResponse = await quotesStoreService.getQuote(versionId);
      
      if (!quoteResponse || !quoteResponse.success) {
        throw new Error('Error al cargar versión');
      }
      
      const quote = quoteResponse.data;
      
      console.log('[FRONT][FINANCIERO] Datos de quote recibidos en loadSpecificVersion:', quote);
      console.log('[FRONT][FINANCIERO] Campos financieros disponibles:', {
        flete: quote.flete,
        descuento_value: quote.descuento_value,
        iva: quote.iva,
        total: quote.total,
        subtotal: quote.subtotal,
        descuento: quote.descuento
      });
      
      // Establecer el ID original para mostrar
      const idParaMostrar = quote.id_original || quote.origin_quote || quote.id;
      setDisplayQuoteId(idParaMostrar);
      
      // Cargar productos de esa versión
      console.log('[FRONT][PRODUCTOS] solicitando productos en loadSpecificVersion para versionId:', versionId);
      const productsResponse = await quotesStoreService.getQuoteProducts(versionId);
      const espacios = productsResponse.data || [];
      console.log('[FRONT][PRODUCTOS] espacios recibidos en loadSpecificVersion:', espacios.length, 'espacios');
      console.log('[FRONT][PRODUCTOS] primer espacio:', espacios[0]);
      
      // Actualizar formulario con datos de esa versión
      setFormData({
        client_id: quote.client_id || '',
        fecha_cotizacion: quote.created_at ? new Date(quote.created_at).toLocaleDateString('es-CO') : '',
        fecha_vencimiento: quote.fecha_vencimiento || '',
        unidad_negocio: quote.unidad_negocio || '',
        asesor_asignado: quote.asesor || user?.full_name || '',
        tipo_referidos: quote.tipo_referidos ? quote.tipo_referidos.toString() : '',
        referido: quote.referido || '',
        centro_costo: quote.centro_costo ? quote.centro_costo.toString() : '',
        forma_pago: quote.forma_pago ? quote.forma_pago.toString() : '',
        tiempo_entrega: quote.tiempo_entrega || '',
        direccion_entrega: quote.direccion_entrega || '',
        ciudad_entrega: quote.ciudad || '',
        tipo_inmueble: quote.tipo_inmueble_id ? quote.tipo_inmueble_id.toString() : ''
      });
      
      if (quote.cliente_nombre) {
        setClientSearch(quote.cliente_nombre);
      }
      
      // Mapear espacios con productos - el backend ya devuelve la estructura agrupada
      const mappedProductsBySpace = espacios.map(espacio => ({
        espacio: espacio.espacio_nombre || 'Sin espacio',
        espacio_id: espacio.espacio_id || Date.now() + Math.random(),
        espacio_nombre: espacio.espacio_nombre || 'Sin espacio',
        productos: espacio.productos.map(product => ({
          id: product.id,
          tipo: 'padre',
          codigo: product.codigo || '',
          descripcion: product.descripcion || '',
          nota: product.nota || '',
          cantidad: parseFloat(product.cantidad) || 0,
          precio: parseFloat(product.precio) || 0,
          descuento: parseFloat(product.descuento) / 100, // Ya viene como porcentaje, dividir por 100
          posicion: product.posicion || 1,
          espacio_id: espacio.espacio_id,
          ka_nl_articulo: product.ka_nl_articulo,
          codigo_grupo: product.codigo_grupo,
          grupo: product.grupo,
          componentes: product.componentes ? product.componentes.map(comp => ({
            id: comp.id,
            tipo: 'hijo',
            codigo: comp.codigo || '',
            descripcion: comp.descripcion || '',
            nota: comp.nota || '',
            cantidad: parseFloat(comp.cantidad) || 0,
            precio: parseFloat(comp.precio) || 0,
            descuento: parseFloat(comp.descuento) / 100, // Ya viene como porcentaje, dividir por 100
            ka_nl_articulo: comp.ka_nl_articulo,
            codigo_grupo: comp.codigo_grupo,
            grupo: comp.grupo
          })) : []
        }))
      }));
      
      console.log('[FRONT][PRODUCTOS] productos mapeados en loadSpecificVersion:', mappedProductsBySpace.length, 'espacios');
      console.log('[FRONT][PRODUCTOS] estructura completa:', JSON.stringify(mappedProductsBySpace, null, 2));
      
      setProductos(mappedProductsBySpace);
      
      // Establecer datos financieros - usar los mismos campos que en loadQuoteData
      const newFinancialData = {
        flete: quote.flete || 0,
        descuentoValue: quote.descuento_value || 0,
        iva: quote.iva || 0,
        total: quote.total || 0
      };
      
      console.log('[FRONT][FINANCIERO] Datos financieros calculados en loadSpecificVersion:', newFinancialData);
      
      // Actualizar tanto financialData como initialFinancialDataOnce
      setFinancialData(newFinancialData);
      financialDataRef.current = newFinancialData;
      setInitialFinancialDataOnce(newFinancialData); // Importante: actualizar para ProductForm
      
      setSelectedVersionId(versionId);
      toast.success(`Versión ${quote.version} cargada`);
      
    } catch (error) {
      console.error('Error cargando versión específica:', error);
      toast.error('Error al cargar la versión seleccionada');
    } finally {
      setLoadingQuote(false);
    }
  };

  const loadQuoteData = async () => {
    try {
      setLoadingQuote(true);
      
      console.log('🔍 Debug - Cargando datos para cotización ID:', quoteId);
      
      // Cargar datos de la cotización
      const quoteResponse = await quotesStoreService.getQuote(quoteId);
      
      if (!quoteResponse) {
        throw new Error('No se recibió respuesta del servidor');
      }
      
      if (quoteResponse.success === false) {
        throw new Error(quoteResponse.message || 'Error en la respuesta del servidor');
      }
      
      if (!quoteResponse.success && !quoteResponse.data) {
        throw new Error('Respuesta del servidor sin estructura esperada');
      }
      
      const quote = quoteResponse.data;
      console.log('🔍 Debug - Datos de cotización extraídos:', quote);
      console.log('🔍 Debug - quote.forma_pago:', quote.forma_pago, 'tipo:', typeof quote.forma_pago);
      console.log('🔍 Debug - quote.referido:', quote.referido, 'tipo:', typeof quote.referido);
      console.log('🔍 Debug - quote.tipo_referidos:', quote.tipo_referidos, 'tipo:', typeof quote.tipo_referidos);
      
      if (!quote) {
        throw new Error('Cotización no encontrada');
      }
      
      // Establecer el ID a mostrar (siempre el original - versión 1)
      const idParaMostrar = quote.id_original || quote.origin_quote || quote.id;
      setDisplayQuoteId(idParaMostrar);
      console.log('📋 ID Original para mostrar:', idParaMostrar);
      
      // Cargar productos de la cotización
      console.log('[FRONT][PRODUCTOS] solicitando productos en loadQuoteData para quoteId:', quoteId);
      const productsResponse = await quotesStoreService.getQuoteProducts(quoteId);
      console.log('🔍 Debug - Respuesta completa de getQuoteProducts:', productsResponse);
      
      const products = productsResponse.data || [];
      console.log('🔍 Debug - Productos extraídos:', products);
      
      // Mapear datos de la cotización al formulario
      setFormData({
        client_id: quote.client_id || '',
        fecha_cotizacion: quote.created_at ? new Date(quote.created_at).toLocaleDateString('es-CO') : '',
        fecha_vencimiento: quote.fecha_vencimiento || '',
        unidad_negocio: quote.unidad_negocio || '',
        asesor_asignado: quote.asesor || user?.full_name || '',
        tipo_referidos: quote.tipo_referidos ? quote.tipo_referidos.toString() : '',
        referido: quote.referido || '',
        centro_costo: quote.centro_costo ? quote.centro_costo.toString() : '',
        forma_pago: quote.forma_pago ? quote.forma_pago.toString() : '',
        tiempo_entrega: quote.tiempo_entrega || '',
        direccion_entrega: quote.direccion_entrega || '',
        ciudad_entrega: quote.ciudad || '',
        tipo_inmueble: quote.tipo_inmueble_id ? quote.tipo_inmueble_id.toString() : ''
      });
      
      // Establecer el nombre del cliente en el campo de búsqueda
      if (quote.cliente_nombre) {
        setClientSearch(quote.cliente_nombre);
      }
      
      // El backend ya devuelve los productos organizados por espacios con estructura padre-hijo
      // Solo necesitamos mapear los productos dentro de cada espacio para asegurar el formato correcto
      
      const mappedProductsBySpaces = products.map(espacio => ({
        espacio_id: espacio.espacio_id,
        espacio_nombre: espacio.espacio_nombre,
        productos: espacio.productos.map(producto => ({
          id: producto.id,
          product_id: producto.product_id,
          espacio_id: producto.espacio_id,
          codigo: producto.codigo || '',
          descripcion: producto.descripcion || '',
          cantidad: parseFloat(producto.cantidad) || 1,
          precio: parseFloat(producto.precio) || 0,
          descuento: (parseFloat(producto.descuento) || 0) / 100, // Convertir de 10 a 0.1 (10%)
          valor_descuento: parseFloat(producto.valor_descuento) || 0,
          nota: producto.nota || '',
          posicion: producto.posicion || 1,
          componentes: producto.componentes ? producto.componentes.map(componente => ({
            id: componente.id,
            product_id: componente.product_id,
            codigo: componente.codigo || '',
            descripcion: componente.descripcion || '',
            cantidad: parseFloat(componente.cantidad) || 1,
            precio: parseFloat(componente.precio) || 0,
            descuento: (parseFloat(componente.descuento) || 0) / 100, // Convertir de 10 a 0.1 (10%)
            valor_descuento: parseFloat(componente.valor_descuento) || 0,
            nota: componente.nota || '',
            subtotal: parseFloat(componente.cantidad) * parseFloat(componente.precio) * (1 - (parseFloat(componente.descuento) || 0) / 100)
          })) : []
        }))
      }));
      
      console.log('🔍 Debug - Productos organizados por espacios:', mappedProductsBySpaces);
      setProductos(mappedProductsBySpaces);
      
      // Establecer datos financieros iniciales SOLO UNA VEZ (no cambia después)
      console.log('🔍 DEBUG - quote.flete:', quote.flete, 'tipo:', typeof quote.flete);
      console.log('🔍 DEBUG - Estableciendo initialFinancialDataOnce');
      
      const initialData = {
        flete: quote.flete || 0,
        descuentoValue: quote.descuento_value || 0,
        iva: quote.iva || 0,
        total: quote.total || 0
      };
      
      // Establecer datos iniciales SOLO UNA VEZ (para ProductForm)
      setInitialFinancialDataOnce(initialData);
      
      // También establecer financialData actual (para display/cálculos)
      setFinancialData(initialData);
      financialDataRef.current = initialData;
      
      console.log('🔍 DEBUG - initialFinancialDataOnce establecido:', initialData);
      
      // Buscar el cliente para mostrar en el campo de búsqueda
      if (quote.client_id) {
        try {
          const clientResponse = await clientService.getClients({
            search: '',
            estado: '1',
            limit: 1000
          });
          const client = clientResponse.data.data.find(c => c.id === quote.client_id);
          if (client) {
            setClientSearch(client.nombre);
          }
        } catch (error) {
          console.error('Error cargando datos del cliente:', error);
        }
      }
      
      // La búsqueda del referido se hará después de cargar las opciones
      console.log('🔍 Debug - quote.referido:', quote.referido, 'tipo:', typeof quote.referido);
      
    } catch (error) {
      console.error('Error cargando datos de la cotización:', error);
      
      let errorMessage = 'Error cargando datos de la cotización';
      
      if (error.response?.status === 404) {
        errorMessage = 'Cotización no encontrada';
      } else if (error.response?.status === 401) {
        errorMessage = 'Sesión expirada. Por favor, inicie sesión nuevamente';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
      
      // Cerrar el modal si hay un error crítico
      if (error.response?.status === 404 || error.response?.status === 401) {
        setTimeout(() => {
          onClose();
        }, 2000);
      }
    } finally {
      setLoadingQuote(false);
    }
  };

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
      toast.error('Error cargando opciones del formulario');
    }
  };

  // Función para buscar y establecer el referido
  const findAndSetReferido = () => {
    if (formData.referido && options.referidos.length > 0) {
      console.log('🔍 Debug - Buscando referido con ID:', formData.referido);
      console.log('🔍 Debug - Referidos disponibles:', options.referidos);
      const referido = options.referidos.find(r => r.id == formData.referido);
      console.log('🔍 Debug - referido encontrado:', referido);
      if (referido) {
        setReferidoSearch(referido.nombre);
        console.log('🔍 Debug - referidoSearch establecido a:', referido.nombre);
      } else {
        console.log('🔍 Debug - No se encontró referido con ID:', formData.referido);
      }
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

  // Función para manejar cambios en productos
  const handleProductosChange = useCallback((nuevosProductos) => {
    setProductos(nuevosProductos);
  }, []);

  // Función para manejar cambios en datos financieros
  const handleFinancialDataChange = useCallback((data) => {
    // Actualizar tanto el estado como la ref
    setFinancialData(data);
    financialDataRef.current = data;
  }, []);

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
      
      // Preparar datos para envío - USAR LA REF, NO EL ESTADO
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
        converted_to_order: 0,
        products: productosPlanos, // Incluir productos en formato plano
        // Campos financieros - USAR LA REF
        descuento: financialDataRef.current.descuentoValue,
        financialData: financialDataRef.current // Incluir todos los datos financieros desde la ref
      };

      const response = await quotesStoreService.updateQuote(quoteId, quoteData);
      
      // Verificar si la respuesta incluye información de la nueva versión
      if (response && response.data) {
        const { version, id: newQuoteId } = response.data;
        if (version) {
          toast.success(`Cotización actualizada - Versión ${version} creada exitosamente`);
          // Recargar el historial de versiones si hay una nueva versión
          if (newQuoteId && newQuoteId !== quoteId) {
            console.log('✨ Nueva versión creada:', newQuoteId);
          }
        } else {
          toast.success('Cotización actualizada exitosamente');
        }
      } else {
        toast.success('Cotización actualizada exitosamente');
      }
      
      onSuccess();
    } catch (error) {
      console.error('Error actualizando cotización:', error);
      toast.error('Error actualizando cotización: ' + (error.response?.data?.message || error.message));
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
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-semibold text-gray-900">
              Editar Cotización #{displayQuoteId}
            </h2>
            {/* Selector de versión */}
            {versions.length > 1 && (
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-gray-700">
                  Versión:
                </label>
                <select
                  value={selectedVersionId || ''}
                  onChange={(e) => {
                    const versionId = parseInt(e.target.value);
                    if (versionId) {
                      loadSpecificVersion(versionId);
                    }
                  }}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500"
                >
                  {versions.map((version) => (
                    <option key={version.id} value={version.id}>
                      {version.version}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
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
            onClick={() => {
              console.log('[FRONT][PRODUCTOS] cambiando a pestaña Productos. quoteId:', quoteId, 'selectedVersionId:', selectedVersionId);
              setActiveTab(2);
            }}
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
          {loadingQuote ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b border-lime-500"></div>
              <span className="ml-3 text-gray-600">Cargando datos de la cotización...</span>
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
                  {/* Fila 1: Cliente y Fecha Cotización */}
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


                  {/* Resto del formulario igual que CreateQuoteModal */}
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
                        <option value="F">Fokuss</option>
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
                  initialFinancialData={initialFinancialDataOnce || { flete: 0, descuentoValue: 0, iva: 0, total: 0 }}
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
            disabled={loading || loadingQuote || !isClientInfoComplete() || productos.length === 0}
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
                <span>Actualizar Cotización</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditQuoteModal;
