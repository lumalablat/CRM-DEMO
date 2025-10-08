import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { sagQueryService } from '../services/sagQueryService';
import { toast } from 'react-hot-toast';
import { 
  FiPackage, 
  FiSearch, 
  FiPlus, 
  FiTrash2,
  FiDollarSign,
  FiX,
  FiEdit3,
  FiHome
} from 'react-icons/fi';

// Función debounce helper
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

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

const ProductForm = ({ espacios, onProductosChange, onFinancialDataChange, initialProducts = [], initialFinancialData = {} }) => {
  
  // Función para convertir productos iniciales a estructura de espacios
  const convertirProductosAEstructuraEspacios = (productos) => {
    console.log('🔧 CONVERSIÓN - Productos recibidos:', productos);
    
    if (!productos || productos.length === 0) {
      console.log('🔧 CONVERSIÓN - No hay productos o array vacío');
      return [];
    }
    
    // Si ya tiene la estructura de espacios, devolverlo tal como está
    if (productos[0] && productos[0].productos) {
      console.log('🔧 CONVERSIÓN - Ya tiene estructura de espacios:', productos);
      return productos;
    }
    
    // Si tiene la estructura antigua (productos directos), convertirla
    console.log('🔧 CONVERSIÓN - Convirtiendo estructura antigua a nueva');
    const espaciosMap = {};
    productos.forEach(producto => {
      console.log('🔧 CONVERSIÓN - Procesando producto:', producto);
      const espacioNombre = producto.espacio || 'Sin espacio';
      if (!espaciosMap[espacioNombre]) {
        espaciosMap[espacioNombre] = {
          espacio: espacioNombre,
          espacio_id: Date.now() + Math.random(),
          espacio_nombre: espacioNombre,
          productos: []
        };
      }
      espaciosMap[espacioNombre].productos.push(producto);
    });
    
    const resultado = Object.values(espaciosMap);
    console.log('🔧 CONVERSIÓN - Resultado final:', resultado);
    return resultado;
  };
  const [productForm, setProductForm] = useState({
    espacio: '',
    codigo: '',
    descripcion: '',
    nota: '',
    cantidad: '',
    descuento: ''
  });
  const [productos, setProductos] = useState([]);
  const [codigosArticulos, setCodigosArticulos] = useState([]);
  const [showCodigoDropdown, setShowCodigoDropdown] = useState(false);
  const [descripcionesArticulos, setDescripcionesArticulos] = useState([]);
  const [showDescripcionDropdown, setShowDescripcionDropdown] = useState(false);
  const [isLoadingProductData, setIsLoadingProductData] = useState(false);
  const [isLoadingCodigos, setIsLoadingCodigos] = useState(false);
  const [isLoadingDescripciones, setIsLoadingDescripciones] = useState(false);
  const [componentesPrevios, setComponentesPrevios] = useState([]);
  const [notasComponentes, setNotasComponentes] = useState({});
  const [flete, setFlete] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [productToEdit, setProductToEdit] = useState(null);
  const [reorderPosition, setReorderPosition] = useState('');
  const [productToReorder, setProductToReorder] = useState(null);

  // Ref para controlar si ya se inicializaron los valores
  const isInitialized = useRef(false);
  
  // Ref para el timeout del debounce del flete
  const fleteDebounceTimer = useRef(null);
  
  // Ref para almacenar el valor del flete (evita re-renders innecesarios)
  const fleteRef = useRef(0);


  // Refs para almacenar valores anteriores y detectar cambios reales
  const prevInitialProductsRef = useRef(null);
  const prevInitialFinancialDataRef = useRef(null);

  // Efecto para detectar cambios reales en los datos iniciales
  useEffect(() => {
    const productsChanged = JSON.stringify(initialProducts) !== JSON.stringify(prevInitialProductsRef.current);
    const financialDataChanged = JSON.stringify(initialFinancialData) !== JSON.stringify(prevInitialFinancialDataRef.current);
    
    if (productsChanged || financialDataChanged) {
      // Solo log en desarrollo si es necesario
      // console.log('⚠️ RESET useEffect - Datos iniciales cambiaron, reseteando inicialización');
      isInitialized.current = false;
      
      // Actualizar las referencias
      prevInitialProductsRef.current = initialProducts;
      prevInitialFinancialDataRef.current = initialFinancialData;
    }
  }, [initialProducts, initialFinancialData]);

  // Efecto para inicializar valores cuando se pasan valores iniciales
  useEffect(() => {
    console.log('🔍 useEffect INICIALIZACIÓN - Inicializando ProductForm');
    console.log('🔍 useEffect INICIALIZACIÓN - initialProducts recibidos:', initialProducts);
    console.log('🔍 useEffect INICIALIZACIÓN - initialProducts.length:', initialProducts.length);
    
    if (initialProducts.length > 0) {
      console.log('🔍 useEffect INICIALIZACIÓN - Productos iniciales:', initialProducts);
      const productosConvertidos = convertirProductosAEstructuraEspacios(initialProducts);
      console.log('🔍 useEffect INICIALIZACIÓN - Productos convertidos:', productosConvertidos);
      setProductos(productosConvertidos);
      console.log('🔍 useEffect INICIALIZACIÓN - Estado productos establecido');
    } else {
      console.log('🔍 useEffect INICIALIZACIÓN - No hay productos iniciales');
    }
    
    if (initialFinancialData.flete !== undefined) {
      const fleteValue = initialFinancialData.flete;
      const fleteFormatted = fleteValue ? parseInt(fleteValue).toLocaleString('es-CO') : '';
      setFlete(fleteFormatted);
      fleteRef.current = fleteValue || 0;
    }
    
    isInitialized.current = true;
    
    // Enviar datos financieros después de la inicialización
    setTimeout(() => {
      if (onFinancialDataChange) {
        const financialData = {
          flete: initialFinancialData.flete || 0,
          descuentoValue: 0,
          iva: 0,
          total: 0
        };
        onFinancialDataChange(financialData);
      }
    }, 100);
  }, [initialProducts, initialFinancialData]);

  // Función para buscar códigos de artículos con debounce
  const searchCodigosArticulos = useCallback(
    debounce(async (searchTerm) => {
      if (!searchTerm || searchTerm.length < 2) {
        setCodigosArticulos([]);
        return;
      }

      setIsLoadingCodigos(true);
      try {
        const response = await sagQueryService.getArticulosCodigos(searchTerm);
        setCodigosArticulos(response.data || []);
      } catch (error) {
        console.error('Error buscando códigos:', error);
        setCodigosArticulos([]);
        toast.error('Error buscando códigos de artículos');
      } finally {
        setIsLoadingCodigos(false);
      }
    }, 300),
    []
  );

  // Función para buscar descripciones de artículos con debounce
  const searchDescripcionesArticulos = useCallback(
    debounce(async (searchTerm) => {
      if (!searchTerm || searchTerm.length < 2) {
        setDescripcionesArticulos([]);
        return;
      }

      setIsLoadingDescripciones(true);
      try {
        // Buscar artículos por descripción
        const response = await sagQueryService.getArticulosPorDescripcion(searchTerm);
        setDescripcionesArticulos(response.data || []);
      } catch (error) {
        console.error('Error buscando descripciones:', error);
        setDescripcionesArticulos([]);
        toast.error('Error buscando descripciones de artículos');
      } finally {
        setIsLoadingDescripciones(false);
      }
    }, 300),
    []
  );

  // Función para manejar cambios en el formulario de productos
  const handleProductFormChange = (field, value) => {
    setProductForm(prev => ({
      ...prev,
      [field]: value
    }));

    // Si cambia el código, buscar descripción y precio
    if (field === 'codigo' && value) {
      loadArticuloData(value);
    }

    // Si cambia la descripción, buscar códigos que coincidan
    if (field === 'descripcion' && value) {
      searchDescripcionesArticulos(value);
      setShowDescripcionDropdown(true);
    }
  };

  // Función para cargar datos del artículo
  const loadArticuloData = async (codigo) => {
    setIsLoadingProductData(true);
    try {
      const [descripcionRes, componentesRes] = await Promise.all([
        sagQueryService.getArticuloDescripcion(codigo),
        sagQueryService.getArticuloComponentes(codigo)
      ]);

      // Cargar componentes previos
      const componentes = componentesRes.data || [];
      setComponentesPrevios(componentes);
      
      // Calcular el precio del producto padre sumando el precio de todos sus componentes
      const precioTotal = componentes.reduce((total, componente) => {
        const cantidad = parseFloat(componente.n_cantidad) || 0;
        const precio = parseFloat(componente.valor_venta_hijo) || 0;
        return total + (cantidad * precio);
      }, 0);

      setProductForm(prev => ({
        ...prev,
        descripcion: descripcionRes.data?.descripcion || '',
        precio: precioTotal
      }));
      
      // Inicializar notas vacías para cada componente
      const notasIniciales = {};
      componentes.forEach(componente => {
        notasIniciales[componente.codigo_hijo] = '';
      });
      setNotasComponentes(notasIniciales);
    } catch (error) {
      console.error('Error cargando datos del artículo:', error);
      toast.error('Error cargando datos del artículo');
    } finally {
      setIsLoadingProductData(false);
    }
  };

  // Función para seleccionar una descripción de artículo
  const handleDescripcionSelect = (codigo) => {
    setProductForm(prev => ({
      ...prev,
      codigo: codigo
    }));
    setShowDescripcionDropdown(false);
    loadArticuloData(codigo);
  };

  // Función para calcular subtotal del producto actual aplicando descuento
  const calcularSubtotal = () => {
    const cantidad = parseFloat(productForm.cantidad) || 0;
    const precio = parseFloat(productForm.precio) || 0;
    const descuento = convertirDescuentoADecimal(productForm.descuento);
    
    // Calcular precio con descuento: precio * (1 - descuento)
    const precioConDescuento = precio * (1 - descuento);
    
    return cantidad * precioConDescuento;
  };

  // Función para recalcular subtotal cuando cambia la cantidad o descuento
  const recalcularSubtotal = () => {
    const subtotal = calcularSubtotal();
    return subtotal;
  };

  // Función para formatear el flete
  const handleFleteChange = (value) => {
    console.log('🔍 handleFleteChange INICIO - value recibido:', value);
    console.log('🔍 handleFleteChange INICIO - flete actual:', flete);
    
    // Eliminar todo excepto números
    const cleanValue = value.replace(/[^0-9]/g, '');
    console.log('🔍 handleFleteChange - cleanValue:', cleanValue);
    
    // Formatear con puntos de miles para mostrar
    const formatted = cleanValue ? parseInt(cleanValue).toLocaleString('es-CO') : '';
    console.log('🔍 handleFleteChange - formatted:', formatted);
    
    setFlete(formatted);
    console.log('🔍 handleFleteChange - DESPUÉS de setFlete');
    
    // Actualizar la ref inmediatamente (sin causar re-render)
    fleteRef.current = cleanValue ? parseInt(cleanValue) : 0;
    console.log('🔍 handleFleteChange - fleteRef.current:', fleteRef.current);
    
    // Limpiar timeout anterior si existe
    if (fleteDebounceTimer.current) {
      clearTimeout(fleteDebounceTimer.current);
    }
    
    // Enviar datos financieros después de 500ms de inactividad
    fleteDebounceTimer.current = setTimeout(() => {
      console.log('🔍 handleFleteChange - DEBOUNCE ejecutándose');
      if (onFinancialDataChange) {
        const descuentoTotal = calcularDescuentoTotal();
        const fleteValue = fleteRef.current;
        const subtotalConDescuento = calcularSubtotalConDescuento();
        const ivaValue = Math.round((subtotalConDescuento + fleteValue) * 0.19 * 100) / 100;
        const totalValue = Math.round((subtotalConDescuento + fleteValue + ivaValue) * 100) / 100;
        
        const financialData = {
          flete: fleteValue,
          descuentoValue: descuentoTotal,
          iva: ivaValue,
          total: totalValue
        };
        
        console.log('🔍 handleFleteChange - ENVIANDO financialData:', financialData);
        onFinancialDataChange(financialData);
      }
    }, 500);
  };


  // Función para obtener el valor numérico del flete
  const getFleteValue = () => {
    return flete ? parseInt(flete.replace(/\./g, '')) : 0;
  };

  // Función para calcular el subtotal general
  // Función para calcular el subtotal SIN descuento (precio original de todos los productos)
  const calcularSubtotalGeneral = () => {
    const subtotal = productos.reduce((total, espacio) => {
      return total + espacio.productos.reduce((espacioTotal, producto) => {
        const precioOriginal = parseFloat(producto.precio) * parseFloat(producto.cantidad);
        return espacioTotal + precioOriginal;
      }, 0);
    }, 0);
    // Redondear a 2 decimales
    return Math.round(subtotal * 100) / 100;
  };

  // Función para calcular el descuento total (suma de descuentos de cada producto)
  const calcularDescuentoTotal = () => {
    const descuentoTotal = productos.reduce((total, espacio) => {
      return total + espacio.productos.reduce((espacioTotal, producto) => {
        const precioOriginal = parseFloat(producto.precio) * parseFloat(producto.cantidad);
        const descuentoDecimal = typeof producto.descuento === 'string' 
          ? convertirDescuentoADecimal(producto.descuento)
          : parseFloat(producto.descuento) || 0;
        const descuento = precioOriginal * descuentoDecimal;
        
        return espacioTotal + descuento;
      }, 0);
    }, 0);
    
    // Redondear a 2 decimales
    return Math.round(descuentoTotal * 100) / 100;
  };

  // Función para calcular el porcentaje de descuento
  const calcularPorcentajeDescuento = () => {
    const subtotalSinDescuento = calcularSubtotalGeneral();
    const descuentoTotal = calcularDescuentoTotal();
    
    if (subtotalSinDescuento === 0) return 0;
    const porcentaje = (descuentoTotal / subtotalSinDescuento) * 100;
    // Redondear a 2 decimales para mostrar
    return Math.round(porcentaje * 100) / 100;
  };

  // Función para calcular el subtotal CON descuento
  const calcularSubtotalConDescuento = () => {
    const subtotalConDesc = calcularSubtotalGeneral() - calcularDescuentoTotal();
    // Redondear a 2 decimales
    return Math.round(subtotalConDesc * 100) / 100;
  };

  // Función para calcular el IVA (19%)
  const calcularIVA = () => {
    // IVA se calcula sobre el subtotal con descuento + flete
    const baseParaIVA = calcularSubtotalConDescuento() + getFleteValue();
    const ivaCalculado = baseParaIVA * 0.19;
    // Redondear a 2 decimales
    return Math.round(ivaCalculado * 100) / 100;
  };

  // Función para calcular el total
  const calcularTotal = () => {
    // El total es: subtotal con descuento + flete + IVA (donde IVA ya incluye el flete)
    const totalCalculado = calcularSubtotalConDescuento() + getFleteValue() + calcularIVA();
    // Redondear a 2 decimales
    return Math.round(totalCalculado * 100) / 100;
  };

  // Efecto para enviar datos financieros automáticamente cuando cambien los productos
  useEffect(() => {
    console.log('🔍 useEffect PRODUCTOS - productos.length:', productos.length);
    console.log('🔍 useEffect PRODUCTOS - fleteRef.current:', fleteRef.current);
    console.log('🔍 useEffect PRODUCTOS - flete (estado):', flete);
    
    if (onFinancialDataChange && productos.length > 0) {
      const descuentoTotal = calcularDescuentoTotal();
      
      // Usar la ref del flete (no el estado) para evitar re-renders innecesarios
      const fleteValue = fleteRef.current;
      const subtotalConDescuento = calcularSubtotalConDescuento();
      // Redondear IVA a 2 decimales
      const ivaValue = Math.round((subtotalConDescuento + fleteValue) * 0.19 * 100) / 100;
      // Redondear total a 2 decimales
      const totalValue = Math.round((subtotalConDescuento + fleteValue + ivaValue) * 100) / 100;
      
      const financialData = {
        flete: fleteValue,
        descuentoValue: descuentoTotal,
        iva: ivaValue,
        total: totalValue
      };
      
      console.log('🔍 useEffect PRODUCTOS - ENVIANDO financialData:', financialData);
      onFinancialDataChange(financialData);
    }
  }, [productos, onFinancialDataChange]); // Solo productos y callback - flete se lee de la ref

  // Efecto para cerrar dropdowns cuando se hace clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.dropdown-container')) {
        setShowCodigoDropdown(false);
        setShowDescripcionDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Función para validar y formatear el descuento
  const handleDescuentoChange = (value) => {
    // Solo permitir números enteros (sin decimales)
    const cleanValue = value.replace(/[^0-9]/g, '');
    
    // Limitar a máximo 3 dígitos (0-999%)
    if (cleanValue.length > 3) {
      return;
    }
    
    setProductForm(prev => ({
      ...prev,
      descuento: cleanValue
    }));
  };

  // Función para convertir el descuento a decimal
  const convertirDescuentoADecimal = (descuentoStr) => {
    if (!descuentoStr || descuentoStr === '') return 0;
    // Convertir número entero a decimal (ej: 5 -> 0.05)
    const valorNumerico = parseFloat(descuentoStr);
    return isNaN(valorNumerico) ? 0 : valorNumerico / 100;
  };


  // Función para manejar cambios en las notas de componentes
  const handleNotaComponenteChange = (codigoComponente, nota) => {
    setNotasComponentes(prev => ({
      ...prev,
      [codigoComponente]: nota
    }));
  };

  // Función para enviar datos financieros
  const sendFinancialData = () => {
    if (onFinancialDataChange) {
      const descuentoTotal = calcularDescuentoTotal();
      const fleteValue = fleteRef.current;
      const subtotalConDescuento = calcularSubtotalConDescuento();
      const ivaValue = Math.round((subtotalConDescuento + fleteValue) * 0.19 * 100) / 100;
      const totalValue = Math.round((subtotalConDescuento + fleteValue + ivaValue) * 100) / 100;
      
      const financialData = {
        flete: fleteValue,
        descuentoValue: descuentoTotal,
        iva: ivaValue,
        total: totalValue
      };
      
      onFinancialDataChange(financialData);
    }
  };

  // Función para eliminar un producto
  const eliminarProducto = (productoId) => {
    const nuevosProductos = productos.map(espacio => {
      const productosFiltrados = espacio.productos.filter(producto => producto.id !== productoId);
      
      // Actualizar las posiciones de los productos restantes
      const productosConPosicionesActualizadas = productosFiltrados.map((producto, index) => ({
        ...producto,
        posicion: index + 1
      }));
      
      return {
        ...espacio,
        productos: productosConPosicionesActualizadas
      };
    }).filter(espacio => espacio.productos.length > 0); // Eliminar espacios vacíos
    
    setProductos(nuevosProductos);
    onProductosChange(nuevosProductos);
    sendFinancialData();
    toast.success('Producto eliminado');
  };

  // Función para editar un producto
  const editarProducto = (producto) => {
    setProductToEdit(producto);
    setShowEditModal(true);
  };

  // Función para guardar cambios del producto editado
  const guardarEdicionProducto = async () => {
    if (!productToEdit) return;

    try {
      // Validaciones básicas
      if (!productToEdit.cantidad || parseFloat(productToEdit.cantidad) <= 0) {
        toast.error('Debe ingresar una cantidad válida');
        return;
      }

      // Recalcular el subtotal con el nuevo descuento
      const descuentoDecimal = typeof productToEdit.descuento === 'string' 
        ? convertirDescuentoADecimal(productToEdit.descuento)
        : productToEdit.descuento;
      const precioConDescuento = (parseFloat(productToEdit.precio) || 0) * (1 - descuentoDecimal);
      const subtotalConDescuento = parseFloat(productToEdit.cantidad) * precioConDescuento;

      // Actualizar el producto padre
      const productoActualizado = {
        ...productToEdit,
        cantidad: parseFloat(productToEdit.cantidad),
        descuento: descuentoDecimal,
        subtotal: subtotalConDescuento
      };

      // Actualizar componentes hijos
      const cantidadPadre = parseFloat(productToEdit.cantidad);
      productoActualizado.componentes = productoActualizado.componentes.map((componente, index) => {
        const cantidadComponente = parseFloat(componente.cantidad) * cantidadPadre;
        const precioComponente = parseFloat(componente.precio) || 0;
        const subtotalComponente = cantidadComponente * precioComponente;

        return {
          ...componente,
          cantidad: cantidadComponente,
          subtotal: subtotalComponente
        };
      });

      // Actualizar la lista de productos buscando dentro de los espacios
      const nuevosProductos = productos.map(espacio => ({
        ...espacio,
        productos: espacio.productos.map(producto => 
          producto.id === productToEdit.id ? productoActualizado : producto
        )
      }));
      
      setProductos(nuevosProductos);
      onProductosChange(nuevosProductos);
      
      // Actualizar el descuento general inmediatamente
      setTimeout(() => sendFinancialData(), 100);
      
      setShowEditModal(false);
      setProductToEdit(null);
      
      toast.success('Producto actualizado exitosamente');
    } catch (error) {
      console.error('Error actualizando producto:', error);
      toast.error('Error actualizando producto: ' + error.message);
    }
  };

  // Función para reordenar productos dentro de su espacio
  const reordenarProducto = (producto, nuevaPosicion) => {
    const posicion = parseInt(nuevaPosicion);
    
    // Encontrar el espacio que contiene el producto
    const espacioContenedor = productos.find(espacio => 
      espacio.productos.some(p => p.id === producto.id)
    );
    
    if (!espacioContenedor) {
      toast.error('No se encontró el espacio del producto');
      return;
    }
    
    if (posicion < 1 || posicion > espacioContenedor.productos.length) {
      toast.error(`La posición debe estar entre 1 y ${espacioContenedor.productos.length}`);
      return;
    }

    // Convertir a índice (base 0)
    const nuevoIndice = posicion - 1;
    const indiceActual = espacioContenedor.productos.findIndex(p => p.id === producto.id);
    
    if (nuevoIndice === indiceActual) {
      toast.error('El producto ya está en esa posición');
      return;
    }

    // Crear nueva lista de productos
    const nuevosProductos = productos.map(espacio => {
      if (espacio.espacio === espacioContenedor.espacio) {
        const productosEspacio = [...espacio.productos];
        const [productoMovido] = productosEspacio.splice(indiceActual, 1);
        productosEspacio.splice(nuevoIndice, 0, productoMovido);
        
        // Actualizar las posiciones de todos los productos en este espacio
        const productosConPosicionesActualizadas = productosEspacio.map((prod, index) => ({
          ...prod,
          posicion: index + 1
        }));
        
        return {
          ...espacio,
          productos: productosConPosicionesActualizadas
        };
      }
      return espacio;
    });
    
    setProductos(nuevosProductos);
    onProductosChange(nuevosProductos);
    sendFinancialData();
    setReorderPosition('');
    setProductToReorder(null);
    
    toast.success(`Producto movido a la posición ${posicion}`);
  };

  // Función para agregar producto
  const agregarProducto = async () => {
    // Validaciones
    if (!productForm.espacio) {
      toast.error('Debe seleccionar un espacio');
      return;
    }
    if (!productForm.codigo) {
      toast.error('Debe seleccionar un código');
      return;
    }
    if (!productForm.cantidad || parseFloat(productForm.cantidad) <= 0) {
      toast.error('Debe ingresar una cantidad válida');
      return;
    }

    if (componentesPrevios.length === 0) {
      toast.error('No se encontraron componentes para este producto');
      return;
    }

    try {
      // Crear producto padre
      const descuentoDecimal = convertirDescuentoADecimal(productForm.descuento);
      const precioConDescuento = (parseFloat(productForm.precio) || 0) * (1 - descuentoDecimal);
      const subtotalConDescuento = parseFloat(productForm.cantidad) * precioConDescuento;
      
      // Obtener el ka_nl_articulo y datos de grupo del padre desde el primer componente
      const kaNlArticuloPadre = componentesPrevios.length > 0 ? componentesPrevios[0].ka_nl_articulo_padre : null;
      const kaNiGrupoPadre = componentesPrevios.length > 0 ? componentesPrevios[0].ka_ni_grupo_padre : null;
      const detalleGrupoPadre = componentesPrevios.length > 0 ? componentesPrevios[0].detalle_grupo_padre : null;
      
      const productoPadre = {
        id: Date.now(),
        tipo: 'padre',
        espacio: productForm.espacio,
        codigo: productForm.codigo,
        descripcion: productForm.descripcion,
        nota: productForm.nota,
        cantidad: parseFloat(productForm.cantidad),
        precio: parseFloat(productForm.precio) || 0,
        descuento: descuentoDecimal,
        subtotal: subtotalConDescuento,
        ka_nl_articulo: kaNlArticuloPadre,
        codigo_grupo: kaNiGrupoPadre,
        grupo: detalleGrupoPadre,
        componentes: []
      };

      // Crear componentes hijos
      const cantidadPadre = parseFloat(productForm.cantidad);
      componentesPrevios.forEach((componente, index) => {
        const cantidadComponente = parseFloat(componente.n_cantidad) * cantidadPadre;
        const precioComponente = parseFloat(componente.valor_venta_hijo) || 0;
        const subtotalComponente = cantidadComponente * precioComponente;
        const disponibilidadFinal = parseFloat(componente.disponibilidad) || 0;
        const notaComponente = notasComponentes[componente.codigo_hijo] || '';

        const componenteHijo = {
          id: Date.now() + index + 1,
          tipo: 'hijo',
          padreId: productoPadre.id,
          espacio: productForm.espacio,
          codigo: componente.codigo_hijo,
          descripcion: componente.detalle_hijo,
          nota: notaComponente,
          cantidad: cantidadComponente,
          precio: precioComponente,
          subtotal: subtotalComponente,
          disponibilidad: disponibilidadFinal,
          ka_nl_articulo: componente.ka_nl_articulo_hijo,
          codigo_grupo: componente.ka_ni_grupo_hijo,
          grupo: componente.detalle_grupo_hijo
        };

        productoPadre.componentes.push(componenteHijo);
      });

      // Agregar producto padre agrupado por espacio
      const nuevosProductos = [...productos];
      
      // Buscar el espacio seleccionado en la lista de espacios disponibles
      const espacioSeleccionado = espacios.find(esp => esp.espacio === productForm.espacio);
      if (!espacioSeleccionado) {
        toast.error('Espacio no encontrado');
        return;
      }
      
      // Buscar si ya existe un espacio para este producto
      const espacioExistente = nuevosProductos.find(espacio => espacio.espacio === productForm.espacio);
      
      // Calcular la siguiente posición disponible en este espacio
      let siguientePosicion = 1;
      if (espacioExistente && espacioExistente.productos && espacioExistente.productos.length > 0) {
        // Encontrar la posición más alta en este espacio y agregar 1
        const maxPosicion = Math.max(...espacioExistente.productos.map(p => p.posicion || 0));
        siguientePosicion = maxPosicion + 1;
      }
      
      // Asignar la posición al producto padre
      productoPadre.posicion = siguientePosicion;
      
      if (espacioExistente) {
        // Si el espacio existe, agregar el producto a su array
        espacioExistente.productos.push(productoPadre);
      } else {
        // Si el espacio no existe, crear un nuevo espacio
        const nuevoEspacio = {
          espacio: productForm.espacio,
          espacio_id: espacioSeleccionado.id,
          espacio_nombre: productForm.espacio,
          productos: [productoPadre]
        };
        nuevosProductos.push(nuevoEspacio);
      }
      
      setProductos(nuevosProductos);
      onProductosChange(nuevosProductos);
      sendFinancialData();
      
      // Limpiar formulario
      setProductForm({
        espacio: '',
        codigo: '',
        descripcion: '',
        nota: '',
        cantidad: '',
        descuento: ''
      });
      setCodigosArticulos([]);
      setShowCodigoDropdown(false);
      setDescripcionesArticulos([]);
      setShowDescripcionDropdown(false);
      setComponentesPrevios([]);
      setNotasComponentes({});

      toast.success(`Producto ${productForm.codigo} agregado con ${componentesPrevios.length} componentes`);
    } catch (error) {
      console.error('Error agregando producto:', error);
      toast.error('Error agregando producto: ' + error.message);
    }
  };


  return (
    <div className="space-y-6">
      {/* Formulario de Productos */}
      <div className="bg-gray-50 p-6 rounded-lg">
        <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
          <FiPackage className="h-5 w-5 mr-2" />
          Agregar Producto
        </h3>
        
        {/* Campos principales en grid responsivo */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Espacio */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Espacio *
            </label>
            <select
              value={productForm.espacio}
              onChange={(e) => handleProductFormChange('espacio', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
              required
            >
              <option value="">Seleccionar...</option>
              {espacios.map((espacio) => (
                <option key={espacio.id} value={espacio.espacio}>
                  {espacio.espacio}
                </option>
              ))}
            </select>
          </div>

          {/* Código */}
          <div className="relative dropdown-container">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Código *
            </label>
            <div className="relative">
              <input
                type="text"
                value={productForm.codigo}
                onChange={(e) => {
                  const value = e.target.value;
                  handleProductFormChange('codigo', value);
                  setShowCodigoDropdown(true);
                  searchCodigosArticulos(value);
                }}
                onFocus={() => setShowCodigoDropdown(true)}
                placeholder="Buscar código..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                required
              />
              <FiSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            </div>
            {showCodigoDropdown && productForm.codigo && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                {isLoadingCodigos ? (
                  <div className="px-3 py-2 text-gray-500 text-sm">Buscando...</div>
                ) : codigosArticulos.length > 0 ? (
                  codigosArticulos.map((articulo, index) => (
                    <button
                      key={articulo.k_sc_codigo_articulo || `articulo-${index}`}
                      type="button"
                      onClick={() => {
                        handleProductFormChange('codigo', articulo.k_sc_codigo_articulo);
                        setShowCodigoDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100 focus:bg-gray-100"
                    >
                      {articulo.k_sc_codigo_articulo}
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-2 text-gray-500 text-sm">No se encontraron códigos</div>
                )}
              </div>
            )}
          </div>

          {/* Descripción */}
          <div className="relative dropdown-container">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Descripción
            </label>
            <div className="relative">
              <input
                type="text"
                value={productForm.descripcion}
                onChange={(e) => {
                  const value = e.target.value;
                  handleProductFormChange('descripcion', value);
                  setShowDescripcionDropdown(true);
                }}
                onFocus={() => setShowDescripcionDropdown(true)}
                placeholder="Buscar por descripción..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
              />
              <FiSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            </div>
            
            {/* Dropdown de descripciones */}
            {showDescripcionDropdown && descripcionesArticulos.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                {isLoadingDescripciones ? (
                  <div className="px-4 py-2 text-sm text-gray-500">Buscando...</div>
                ) : (
                  descripcionesArticulos.map((articulo, index) => (
                    <button
                      key={articulo.k_sc_codigo_articulo || `descripcion-${index}`}
                      type="button"
                      onClick={() => {
                        handleDescripcionSelect(articulo.k_sc_codigo_articulo);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100 focus:bg-gray-100"
                    >
                      <div className="flex flex-col">
                        <span className="font-medium text-gray-900">{articulo.k_sc_codigo_articulo}</span>
                        <span className="text-sm text-gray-600">{articulo.sc_detalle_articulo}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
            
            {isLoadingProductData && (
              <div className="text-xs text-gray-500 mt-1">Cargando datos...</div>
            )}
          </div>
        </div>

        {/* Fila de campos numéricos - separada del grid principal */}
        <div className="mt-4">
          <div className="grid grid-cols-4 gap-4">
            {/* Cantidad */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cantidad *
              </label>
              <input
                type="number"
                min="1"
                value={productForm.cantidad}
                onChange={(e) => handleProductFormChange('cantidad', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                required
              />
            </div>

            {/* Descuento */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Descuento (%)
              </label>
              <input
                type="text"
                value={productForm.descuento}
                onChange={(e) => handleDescuentoChange(e.target.value)}
                placeholder="Ej: 5"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
              />
              <div className="text-xs text-gray-500 mt-1">
                Solo números enteros (ej: 5 = 5%)
              </div>
            </div>

            {/* Precio */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Precio
              </label>
              <input
                type="text"
                value={`${formatCurrencyColombian(productForm.precio || 0)}`}
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
                placeholder="Auto"
              />
              {/* Mostrar valor descuento si hay descuento */}
              {productForm.descuento && parseFloat(productForm.descuento.replace(',', '.')) > 0 && (
                <div className="text-xs text-green-600 mt-1">
                  Valor descuento: ${formatCurrencyColombian((productForm.precio || 0) * parseFloat(productForm.cantidad || 1) * convertirDescuentoADecimal(productForm.descuento))}
                </div>
              )}
            </div>

            {/* Subtotal con descuento */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Subtotal con descuento
              </label>
              <input
                type="text"
                value={`${formatCurrencyColombian(recalcularSubtotal())}`}
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
              />
            </div>
          </div>
        </div>

        {/* Nota - completamente separada */}
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Nota
          </label>
          <textarea
            value={productForm.nota}
            onChange={(e) => handleProductFormChange('nota', e.target.value)}
            placeholder="Nota opcional"
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 resize-none"
          />
        </div>

        {/* Vista Previa de Componentes */}
        {componentesPrevios.length > 0 && (
          <div className="mt-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">
              Componentes del Producto ({componentesPrevios.length})
            </h4>
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Código
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Descripción
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Cantidad
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Precio
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Disponibilidad
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Notas
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {componentesPrevios.map((componente, index) => (
                      <tr key={componente.codigo_hijo || `component-prev-${index}`}>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                          {componente.codigo_hijo}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          <div className="max-w-xs truncate">
                            {componente.detalle_hijo}
                          </div>
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                          {componente.n_cantidad}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                          ${formatCurrencyColombian(parseFloat(componente.valor_venta_hijo))}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            parseFloat(componente.disponibilidad) > 0 ? 'bg-blue-100 text-blue-800' : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {componente.disponibilidad !== null && componente.disponibilidad !== undefined ? componente.disponibilidad : 0}
                          </span>
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                          <input
                            type="text"
                            value={notasComponentes[componente.codigo_hijo] || ''}
                            onChange={(e) => handleNotaComponenteChange(componente.codigo_hijo, e.target.value)}
                            placeholder="Nota opcional"
                            className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-lime-500"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={agregarProducto}
            className="px-4 py-2 text-sm font-medium text-white bg-lime-600 border border-transparent rounded-md hover:bg-lime-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500 flex items-center space-x-2"
          >
            <FiPlus className="h-4 w-4" />
            <span>Agregar Producto</span>
          </button>
        </div>
      </div>
      
      {/* Lista de Productos Agregados */}
      {console.log('🔍 RENDER - Productos actuales:', productos)}
      {console.log('🔍 RENDER - Estructura detallada:', JSON.stringify(productos, null, 2))}
      {productos.length > 0 && (
  <div>
    <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
      <FiPackage className="h-5 w-5 mr-2" />
      Productos Agregados ({productos.reduce((total, espacio) => total + (espacio.productos ? espacio.productos.length : 0), 0)})
    </h3>
    
    <div className="space-y-6">
      {console.log('🔍 FILTRO - Espacios antes del filtro:', productos)}
      {productos.filter(espacio => {
        const hasProducts = espacio.productos && espacio.productos.length > 0;
        console.log(`🔍 FILTRO - Espacio "${espacio.espacio_nombre}":`, {
          hasProducts,
          productosLength: espacio.productos ? espacio.productos.length : 'undefined',
          productos: espacio.productos
        });
        return hasProducts;
      }).map((espacio, espacioIndex) => (
        <div key={espacio.espacio_id || `espacio-${espacioIndex}`} className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
          {/* Header del Espacio */}
          <div className="bg-gray-100 px-6 py-3 border-b border-gray-200">
            <h4 className="text-md font-semibold text-gray-800 flex items-center">
              <FiHome className="h-4 w-4 mr-2" />
              Espacio: {espacio.espacio_nombre || 'Sin espacio'}
              <span className="ml-2 text-sm font-normal text-gray-600">
                ({espacio.productos ? espacio.productos.length : 0} productos)
              </span>
            </h4>
          </div>
          
          {/* Productos del Espacio */}
          <div className="space-y-2 p-4">
            {espacio.productos && espacio.productos.length > 0 ? (
              espacio.productos.map((producto, index) => (
                <div key={producto.id || `product-${index}`} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  {/* Producto Padre */}
                  <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <div className="flex items-center space-x-2">
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              #{index + 1}
                            </span>
                            <FiPackage className="h-4 w-4 text-gray-500" />
                            <span className="text-sm font-medium text-gray-900">
                              {producto.codigo} - {producto.descripcion}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs text-gray-500">
                          Cantidad: {producto.cantidad || 0} | Precio: ${formatCurrencyColombian(producto.precio || 0)} | Descuento: {((producto.descuento || 0) * 100).toFixed(2)}% | Valor descuento: ${formatCurrencyColombian((producto.precio || 0) * (producto.cantidad || 0) * (producto.descuento || 0))}
                          {(producto.descuento || 0) > 0 && (
                            <span className="text-green-600 ml-1">
                              (Precio con descuento: ${formatCurrencyColombian((producto.precio || 0) * (1 - (producto.descuento || 0)))})
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="text-xs text-gray-500">
                          Posición: {producto.posicion || index + 1}
                        </div>
                        <div className="flex items-center space-x-1">
                          <input
                            type="number"
                            min="1"
                            max={espacio.productos.length}
                            value={productToReorder?.id === producto.id ? reorderPosition : ''}
                            onChange={(e) => {
                              if (productToReorder?.id === producto.id) {
                                setReorderPosition(e.target.value);
                              } else {
                                setProductToReorder(producto);
                                setReorderPosition(e.target.value);
                              }
                            }}
                            placeholder="Pos"
                            className="w-12 px-1 py-1 text-xs border border-gray-300 rounded text-center focus:outline-none focus:ring-1 focus:ring-lime-500"
                            title={`Posición (1-${espacio.productos.length})`}
                          />
                        {productToReorder?.id === producto.id && reorderPosition && (
                          <button
                            type="button"
                            onClick={() => reordenarProducto(producto, reorderPosition)}
                            className="text-green-600 hover:text-green-800 p-1 text-xs"
                            title="Mover a posición"
                          >
                            ✓
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => editarProducto(producto)}
                        className="text-blue-600 hover:text-blue-800 p-1 mr-2"
                        title="Editar producto"
                      >
                        <FiEdit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => eliminarProducto(producto.id)}
                        className="text-red-600 hover:text-red-800 p-1"
                        title="Eliminar producto"
                      >
                        <FiTrash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {producto.nota && (
                    <div className="mt-2 text-xs text-gray-600">
                      Nota: {producto.nota}
                    </div>
                  )}
                </div>

                {/* Componentes Hijos */}
                {producto.componentes && producto.componentes.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Código
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Descripción
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Cantidad
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Precio
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Subtotal
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Notas
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {producto.componentes.map((componente, compIndex) => (
                          <tr key={componente.id || `component-${compIndex}`} className="bg-gray-50">
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                              {componente.codigo}
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-900">
                              <div className="max-w-xs truncate">
                                {componente.descripcion}
                              </div>
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                              {componente.cantidad}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                              ${formatCurrencyColombian(componente.precio)}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                              ${formatCurrencyColombian(componente.subtotal)}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                              {componente.nota && (
                                <span className="text-xs text-gray-600">
                                  {componente.nota}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                </div>
              ))
            ) : (
              <div className="text-center py-4 text-gray-500">
                No hay productos en este espacio
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  </div>
)}

      {/* Resumen Financiero Completo */}
      {productos.length > 0 && (
        <div className="mt-6 bg-gray-50 border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <FiDollarSign className="h-5 w-5 mr-2" />
            Resumen Financiero
          </h4>
          
          <div className="space-y-3">
            {/* Subtotal */}
            <div className="flex justify-between items-center py-2 border-b border-gray-200">
              <span className="text-gray-700 font-medium">Subtotal:</span>
              <span className="text-gray-900 font-semibold">
                ${formatCurrencyColombian(calcularSubtotalGeneral())}
              </span>
            </div>

            {/* Flete */}
            <div className="flex justify-between items-center py-2 border-b border-gray-200">
              <span className="text-gray-700 font-medium">Flete:</span>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={flete}
                  onChange={(e) => handleFleteChange(e.target.value)}
                  placeholder="0"
                  className="w-32 px-2 py-1 border border-gray-300 rounded text-right focus:outline-none focus:ring-2 focus:ring-lime-500"
                />
              </div>
            </div>

            {/* Descuento */}
            <div className="flex justify-between items-center py-2 border-b border-gray-200">
              <span className="text-gray-700 font-medium">Descuento:</span>
              <div className="text-right">
                <div className="text-gray-900 font-semibold">
                  {calcularPorcentajeDescuento().toFixed(2)}%
                </div>
                <div className="text-sm text-gray-600">
                  ${formatCurrencyColombian(calcularDescuentoTotal())}
                </div>
              </div>
            </div>

            {/* Subtotal con descuento */}
            <div className="flex justify-between items-center py-2 border-b border-gray-200">
              <span className="text-gray-700 font-medium">Subtotal con descuento:</span>
              <span className="text-gray-900 font-semibold">
                ${formatCurrencyColombian(calcularSubtotalConDescuento())}
              </span>
            </div>

            {/* IVA */}
            <div className="flex justify-between items-center py-2 border-b border-gray-200">
              <span className="text-gray-700 font-medium">IVA (19%):</span>
              <span className="text-gray-900 font-semibold">
                ${formatCurrencyColombian(calcularIVA())}
              </span>
            </div>

            {/* Total */}
            <div className="flex justify-between items-center py-3 bg-blue-50 rounded-lg px-4 mt-4">
              <span className="text-lg font-bold text-blue-900">Total:</span>
              <span className="text-2xl font-bold text-blue-900">
                ${formatCurrencyColombian(calcularTotal())}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Edición de Producto */}
      {showEditModal && productToEdit && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">
                Editar Producto - {productToEdit.codigo}
              </h3>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setProductToEdit(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX className="h-6 w-6" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              {/* Información del producto */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Descripción
                    </label>
                    <input
                      type="text"
                      value={productToEdit.descripcion}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Precio
                    </label>
                    <input
                      type="text"
                      value={`${formatCurrencyColombian(productToEdit.precio)}`}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
                    />
                  </div>
                </div>
              </div>

              {/* Campos editables */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cantidad *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={productToEdit.cantidad}
                    onChange={(e) => setProductToEdit({
                      ...productToEdit,
                      cantidad: parseFloat(e.target.value) || 0
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Descuento (%)
                  </label>
                  <input
                    type="text"
                    value={(() => {
                      // Si descuento es un número decimal (0.05), convertirlo a porcentaje string
                      if (typeof productToEdit.descuento === 'number') {
                        return (productToEdit.descuento * 100).toString().replace('.', ',');
                      }
                      // Si ya es un string, usarlo directamente
                      return productToEdit.descuento || '';
                    })()}
                    onChange={(e) => {
                      const value = e.target.value;
                      // Solo permitir números, comas y un máximo de 2 decimales
                      const cleanValue = value.replace(/[^0-9,]/g, '');
                      
                      // Verificar que solo haya una coma
                      const parts = cleanValue.split(',');
                      if (parts.length > 2) {
                        return;
                      }
                      
                      // Limitar a 2 decimales después de la coma
                      if (parts.length === 2 && parts[1].length > 2) {
                        return;
                      }
                      
                      setProductToEdit({
                        ...productToEdit,
                        descuento: cleanValue
                      });
                    }}
                    placeholder="Ej: 5"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
                  />
                  <div className="text-xs text-gray-500 mt-1">
                    Solo números enteros (ej: 5 = 5%)
                  </div>
                </div>
              </div>

              {/* Nota */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nota
                </label>
                <textarea
                  value={productToEdit.nota || ''}
                  onChange={(e) => setProductToEdit({
                    ...productToEdit,
                    nota: e.target.value
                  })}
                  placeholder="Nota opcional"
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 resize-none"
                />
              </div>

              {/* Vista previa del subtotal */}
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Subtotal actualizado:</span>
                  <span className="text-lg font-bold text-blue-900">
                    ${(() => {
                      const descuentoDecimal = typeof productToEdit.descuento === 'string' 
                        ? convertirDescuentoADecimal(productToEdit.descuento)
                        : productToEdit.descuento;
                      const precioConDescuento = productToEdit.precio * (1 - descuentoDecimal);
                      const subtotal = productToEdit.cantidad * precioConDescuento;
                      return formatCurrencyColombian(subtotal);
                    })()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 p-6 border-t border-gray-200">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setProductToEdit(null);
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              >
                Cancelar
              </button>
              <button
                onClick={guardarEdicionProducto}
                className="px-4 py-2 text-sm font-medium text-white bg-lime-600 border border-transparent rounded-md hover:bg-lime-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500"
              >
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductForm;
