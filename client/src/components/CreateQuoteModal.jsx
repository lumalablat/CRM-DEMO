import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { quotesStoreService } from '../services/quotesStoreService';
import { toast } from 'react-hot-toast';
import { 
  FiX, 
  FiUser, 
  FiCalendar, 
  FiBuilding, 
  FiMapPin, 
  FiHome,
  FiPercent,
  FiFileText,
  FiPlus,
  FiSearch
} from 'react-icons/fi';

const CreateQuoteModal = ({ isOpen, onClose, onSuccess }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(1);
  const [loading, setLoading] = useState(false);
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
    tipo_inmueble: '',
    descuento: '',
    notas: ''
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

  useEffect(() => {
    if (isOpen) {
      // Calcular fecha de vencimiento (15 días después)
      const fechaVencimiento = new Date();
      fechaVencimiento.setDate(fechaVencimiento.getDate() + 15);
      setFormData(prev => ({
        ...prev,
        fecha_vencimiento: fechaVencimiento.toISOString().split('T')[0]
      }));
      
      loadOptions();
    }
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
      const quoteData = {
        client_id: formData.client_id,
        fecha_vencimiento: formData.fecha_vencimiento,
        unidad_negocio: formData.unidad_negocio,
        tipo_referidos: formData.tipo_referidos || null,
        referido: formData.referido || null,
        centro_costo: formData.centro_costo,
        forma_pago: formData.forma_pago,
        tiempo_entrega: parseInt(formData.tiempo_entrega),
        direccion_entrega: formData.direccion_entrega,
        ciudad_entrega: formData.ciudad_entrega,
        tipo_inmueble: formData.tipo_inmueble,
        descuento: formData.descuento ? parseFloat(formData.descuento) / 100 : null,
        nota_despacho: formData.notas || null,
        estado: 6, // Estado para cotizaciones nuevas
        converted_to_order: 0
      };

      await quotesStoreService.createQuote(quoteData);
      onSuccess();
    } catch (error) {
      console.error('Error creando cotización:', error);
      toast.error('Error creando cotización: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const filteredClients = options.clients.filter(client =>
    client.nombre.toLowerCase().includes(clientSearch.toLowerCase())
  );

  const filteredReferidos = options.referidos.filter(referido =>
    referido.nombre.toLowerCase().includes(referidoSearch.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Crear Nueva Cotización
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <FiX className="h-6 w-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveTab(1)}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 1
                  ? 'border-[#CCFF26] text-[#CCFF26]'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <FiUser className="inline h-4 w-4 mr-2" />
              Información del Cliente
            </button>
            <button
              onClick={() => setActiveTab(2)}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 2
                  ? 'border-[#CCFF26] text-[#CCFF26]'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <FiFileText className="inline h-4 w-4 mr-2" />
              Productos
            </button>
          </nav>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-6">
          {activeTab === 1 && (
            <div className="space-y-6">
              {/* Fila 1: Cliente y Fecha Cotización */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiUser className="inline h-4 w-4 mr-2" />
                    Nombre o Razón Social *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      placeholder="Buscar cliente..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
                    />
                    <FiSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  </div>
                  {clientSearch && filteredClients.length > 0 && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {filteredClients.map((client) => (
                        <button
                          key={client.id}
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({ ...prev, client_id: client.id }));
                            setClientSearch(client.nombre);
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-gray-100 focus:bg-gray-100"
                        >
                          {client.nombre}
                        </button>
                      ))}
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiCalendar className="inline h-4 w-4 mr-2" />
                    Fecha Vencimiento *
                  </label>
                  <input
                    type="date"
                    value={formData.fecha_vencimiento}
                    onChange={(e) => handleInputChange('fecha_vencimiento', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiBuilding className="inline h-4 w-4 mr-2" />
                    Unidad de Negocio *
                  </label>
                  <select
                    value={formData.unidad_negocio}
                    onChange={(e) => handleInputChange('unidad_negocio', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
                    required
                  >
                    <option value="">Seleccionar...</option>
                    <option value="Fokuss">Fokuss</option>
                    <option value="Lumen">Lumen</option>
                  </select>
                </div>
              </div>

              {/* Fila 3: Asesor y Tipo Referidos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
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
              <div className="grid grid-cols-1 gap-6">
                <div className="relative">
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
                      onChange={(e) => setReferidoSearch(e.target.value)}
                      placeholder="Buscar referido..."
                      disabled={!formData.tipo_referidos}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent disabled:bg-gray-100 disabled:text-gray-500"
                    />
                    <FiSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  </div>
                  {referidoSearch && formData.tipo_referidos && filteredReferidos.length > 0 && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {filteredReferidos.map((referido) => (
                        <button
                          key={referido.id}
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({ ...prev, referido: referido.id }));
                            setReferidoSearch(referido.nombre);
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiBuilding className="inline h-4 w-4 mr-2" />
                    Centro de Costos *
                  </label>
                  <select
                    value={formData.centro_costo}
                    onChange={(e) => handleInputChange('centro_costo', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
                    required
                  />
                </div>
              </div>

              {/* Fila 7: Ciudad y Tipo Inmueble */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiMapPin className="inline h-4 w-4 mr-2" />
                    Ciudad de Entrega *
                  </label>
                  <select
                    value={formData.ciudad_entrega}
                    onChange={(e) => handleInputChange('ciudad_entrega', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
                    required
                  >
                    <option value="">Seleccionar...</option>
                    {options.ciudades.map((ciudad) => (
                      <option key={ciudad.id} value={ciudad.name}>
                        {ciudad.name}
                      </option>
                    ))}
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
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

              {/* Fila 8: Descuento y Notas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiPercent className="inline h-4 w-4 mr-2" />
                    Descuento %
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formData.descuento}
                    onChange={(e) => handleInputChange('descuento', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiFileText className="inline h-4 w-4 mr-2" />
                    Notas
                  </label>
                  <textarea
                    value={formData.notas}
                    onChange={(e) => handleInputChange('notas', e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#CCFF26] focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 2 && (
            <div className="text-center py-12">
              <FiFileText className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Productos</h3>
              <p className="mt-1 text-sm text-gray-500">
                La funcionalidad de productos estará disponible próximamente.
              </p>
            </div>
          )}

          {/* Footer */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || activeTab !== 1}
              className="px-4 py-2 text-sm font-medium text-white bg-[#CCFF26] border border-transparent rounded-md hover:bg-[#B8E626] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#CCFF26] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline-block"></div>
                  Creando...
                </>
              ) : (
                'Crear Cotización'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateQuoteModal;
