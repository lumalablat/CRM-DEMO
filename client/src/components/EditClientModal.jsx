import { useState, useEffect } from 'react';
import { FiX, FiSave, FiUser, FiCreditCard, FiBriefcase, FiUpload } from 'react-icons/fi';
import { clientService } from '../services/api';
import RUTUploader from './RUTUploader';

const EditClientModal = ({ isOpen, onClose, clientId, onClientUpdated }) => {
  const [activeTab, setActiveTab] = useState(1);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Estados para los datos del formulario
  const [formData, setFormData] = useState({
    // Información Cliente
    primer_nombre: '',
    segundo_nombre: '',
    primer_apellido: '',
    segundo_apellido: '',
    genero: '',
    country_code: '',
    department_code: '',
    ciudad: '',
    direccion: '',
    naturaleza: '',
    tipo_documento: '',
    documento: '',
    digito_verificacion: '',
    telefono_principal: '',
    email: '',
    envio_informacion: '',
    habeas_data: '',
    origen: '',
    
    // Datos Contables
    email_factura_electronica: '',
    es_retenedor_fuente: '',
    retencion_fuente: '',
    responsabilidad_fiscal: '',
    iva: '',
    
    // Datos Comerciales
    actividad_comercial: '',
    
    // SAG
    enviar_sag: false
  });

  // Estados para opciones de dropdowns
  const [dropdownOptions, setDropdownOptions] = useState({
    countries: [],
    departments: [],
    cities: [],
    documentsTypes: [],
    origins: [],
    tiposRetencion: [],
    tiposRespFiscal: [],
    costCenters: [],
    actividadesComerciales: []
  });


  const [errors, setErrors] = useState({});
  const [rutData, setRutData] = useState(null);

  // Función para manejar datos extraídos del RUT
  const handleRUTDataExtracted = (data) => {
    console.log('📋 Datos extraídos del RUT:', data);
    setRutData(data);
    
    // Actualizar el formulario con los datos extraídos
    setFormData(prev => ({
      ...prev,
      ...data
    }));

    // Limpiar errores de validación
    setErrors({});

    // Mostrar mensaje de éxito
    alert('RUT procesado exitosamente. Los campos se han actualizado automáticamente. Revisa y edita si es necesario.');
  };

  // Función para manejar errores del RUT
  const handleRUTError = (error) => {
    console.error('❌ Error procesando RUT:', error);
    setRutData(null);
  };

  // Cargar datos iniciales cuando se abre el modal
  useEffect(() => {
    if (isOpen && clientId) {
      // Primero cargar las opciones del dropdown, luego los datos del cliente
      loadDropdownOptions().then((options) => {
        loadClientData(options);
      });
    }
  }, [isOpen, clientId]);

  // Cargar datos del cliente
  const loadClientData = async (options = null) => {
    try {
      setLoading(true);
      const response = await clientService.getClient(clientId);
      if (response.data) {
        const clientData = response.data;
        
        // Cargar datos básicos del cliente
        console.log('🔍 Client data received:', clientData);
        console.log('🔍 es_retenedor_fuente value:', clientData.es_retenedor_fuente, 'type:', typeof clientData.es_retenedor_fuente);
        
        // Convertir valores específicos para mostrar correctamente
        const processedClientData = {
          ...clientData,
          // Convertir es_retenedor_fuente: 0 -> "N", 1 -> "S", "N" -> "N", "S" -> "S"
          es_retenedor_fuente: clientData.es_retenedor_fuente === 0 || clientData.es_retenedor_fuente === '0' ? 'N' : 
                             clientData.es_retenedor_fuente === 1 || clientData.es_retenedor_fuente === '1' ? 'S' : 
                             clientData.es_retenedor_fuente || '',
          // Convertir iva: 0 -> "N", 1 -> "S", "N" -> "N", "S" -> "S"
          iva: clientData.iva === 0 || clientData.iva === '0' ? 'N' : 
               clientData.iva === 1 || clientData.iva === '1' ? 'S' : 
               clientData.iva || '',
          // Para el origen: si tenemos origen_tipo, buscar el ID correspondiente en las opciones
          origen: clientData.origen_tipo ? 
            ((options?.origins || dropdownOptions.origins).find(origin => origin.tipo === clientData.origen_tipo)?.id || '') : 
            (clientData.origen || '')
        };
        
        console.log('🔄 Processed client data - es_retenedor_fuente:', processedClientData.es_retenedor_fuente, 'iva:', processedClientData.iva);
        console.log('🔍 Origen debug - origen_tipo:', clientData.origen_tipo, 'origen processed:', processedClientData.origen);
        console.log('🔍 Available origins:', options?.origins || dropdownOptions.origins);
        
        setFormData({
          ...formData,
          ...processedClientData
        });
        
        // Si el cliente tiene una ciudad, cargar automáticamente país y departamento
        if (clientData.ciudad) {
          try {
            console.log('🌍 Loading location info for city dane_code:', clientData.ciudad);
            const locationResponse = await clientService.getCityLocationInfo(clientData.ciudad);
            const locationData = locationResponse.data;
            
            console.log('🌍 Location data received:', locationData);
            
            // Actualizar formData con información de ubicación
            setFormData(prev => ({
              ...prev,
              ...processedClientData,
              country_code: locationData.country_code,
              department_code: locationData.department_code
            }));
            
            // Cargar departamentos para el país
            if (locationData.country_code) {
              await loadDepartments(locationData.country_code);
            }
            
            // Cargar ciudades para el departamento
            if (locationData.department_code) {
              await loadCities(locationData.department_code);
            }
            
          } catch (locationError) {
            console.error('Error loading location info:', locationError);
            // No es crítico, continuar con los datos del cliente
          }
        }
      }
    } catch (error) {
      console.error('Error loading client data:', error);
      if (error.response?.status === 404) {
        alert('Cliente no encontrado. Es posible que haya sido eliminado.');
        onClose(); // Cerrar el modal si el cliente no existe
      } else {
        alert('Error al cargar los datos del cliente');
      }
    } finally {
      setLoading(false);
    }
  };

  // Cargar opciones para dropdowns
  const loadDropdownOptions = async () => {
    try {
      const [countries, documentsTypes, origins, tiposRetencion, tiposRespFiscal, costCenters, actividadesComerciales] = await Promise.all([
        clientService.getCountries(),
        clientService.getDocumentsTypes(),
        clientService.getOrigins(),
        clientService.getTiposRetencion(),
        clientService.getTiposRespFiscal(),
        clientService.getCostCenters(),
        clientService.getActividadesComerciales()
      ]);

      const options = {
        countries: countries?.data || [],
        documentsTypes: documentsTypes?.data || [],
        origins: origins?.data || [],
        tiposRetencion: tiposRetencion?.data || [],
        tiposRespFiscal: tiposRespFiscal?.data || [],
        costCenters: costCenters?.data || [],
        actividadesComerciales: actividadesComerciales?.data || [],
        departments: [],
        cities: []
      };

      setDropdownOptions(options);
      return options;

      // Cargar departamentos si ya hay un país seleccionado
      if (formData.country_code) {
        loadDepartments(formData.country_code);
      }
    } catch (error) {
      console.error('Error loading dropdown options:', error);
    }
  };

  // Cargar departamentos por país
  const loadDepartments = async (countryCode) => {
    try {
      const response = await clientService.getDepartments(countryCode);
      setDropdownOptions(prev => ({
        ...prev,
        departments: response.data || []
      }));

      // Cargar ciudades si ya hay un departamento seleccionado
      if (formData.department_code) {
        loadCities(formData.department_code);
      }
    } catch (error) {
      console.error('Error loading departments:', error);
    }
  };

  // Cargar ciudades por departamento
  const loadCities = async (departmentCode) => {
    try {
      const response = await clientService.getCitiesByDepartment(departmentCode);
      setDropdownOptions(prev => ({
        ...prev,
        cities: response.data || []
      }));
    } catch (error) {
      console.error('Error loading cities:', error);
    }
  };

  // Manejar cambios en los campos
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Limpiar error del campo
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }

    // Manejar dependencias de dropdowns
    if (field === 'country_code') {
      setFormData(prev => ({
        ...prev,
        department_code: '',
        ciudad: ''
      }));
      if (value) {
        loadDepartments(value);
      }
    } else if (field === 'department_code') {
      setFormData(prev => ({
        ...prev,
        ciudad: ''
      }));
      if (value) {
        loadCities(value);
      }
    }
    
    // Validación automática para retencion_fuente
    if (field === 'es_retenedor_fuente' && value === 'N') {
      // Si selecciona "No" en es_retenedor_fuente, asignar automáticamente tipos_retencion.id=1
      setFormData(prev => ({
        ...prev,
        [field]: value,
        retencion_fuente: '1'
      }));
      return; // Evitar la actualización duplicada del estado
    }
  };

  // Validar formulario
  const validateForm = () => {
    const newErrors = {};

    // Validaciones básicas
    if (!formData.primer_nombre.trim()) {
      newErrors.primer_nombre = 'El primer nombre es requerido';
    }
    if (!formData.primer_apellido.trim()) {
      newErrors.primer_apellido = 'El primer apellido es requerido';
    }
    if (!formData.documento || !String(formData.documento).trim()) {
      newErrors.documento = 'El documento es requerido';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'El email es requerido';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'El email no es válido';
    }

    // Validaciones obligatorias para SAG
    if (formData.enviar_sag) {
      const sagRequiredFields = {
        actividad_comercial: 'La actividad comercial es requerida para envío a SAG',
        country_code: 'El país es requerido para envío a SAG',
        department_code: 'El departamento es requerido para envío a SAG',
        ciudad: 'La ciudad es requerida para envío a SAG',
        naturaleza: 'La naturaleza es requerida para envío a SAG',
        tipo_documento: 'El tipo de documento es requerido para envío a SAG',
        documento: 'El documento es requerido para envío a SAG',
        direccion: 'La dirección es requerida para envío a SAG',
        telefono_principal: 'El teléfono es requerido para envío a SAG',
        email: 'El correo es requerido para envío a SAG',
        es_retenedor_fuente: 'Es retenedor fuente es requerido para envío a SAG',
        responsabilidad_fiscal: 'La responsabilidad fiscal es requerida para envío a SAG',
        email_factura_electronica: 'El correo de factura electrónica es requerido para envío a SAG'
      };

      Object.entries(sagRequiredFields).forEach(([field, message]) => {
        if (!formData[field] || (typeof formData[field] === 'string' && !formData[field].trim())) {
          newErrors[field] = message;
        }
      });
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Guardar cambios
  const handleSave = async () => {
    if (!validateForm()) {
      // Mostrar mensaje específico si faltan campos para SAG
      if (formData.enviar_sag) {
        const sagErrors = Object.keys(errors).filter(field => 
          ['actividad_comercial', 'country_code', 'department_code', 'ciudad', 'naturaleza', 
           'tipo_documento', 'documento', 'direccion', 'telefono_principal', 'email', 
           'es_retenedor_fuente', 'responsabilidad_fiscal', 'email_factura_electronica'].includes(field)
        );
        
        if (sagErrors.length > 0) {
          alert(`Para enviar el cliente a SAG, debe completar los siguientes campos obligatorios:\n\n${sagErrors.map(field => {
            const fieldNames = {
              'actividad_comercial': 'Actividad comercial',
              'country_code': 'País',
              'department_code': 'Departamento', 
              'ciudad': 'Ciudad',
              'naturaleza': 'Naturaleza',
              'tipo_documento': 'Tipo de documento',
              'documento': 'Documento',
              'direccion': 'Dirección',
              'telefono_principal': 'Teléfono',
              'email': 'Correo',
              'es_retenedor_fuente': 'Es retenedor fuente',
              'responsabilidad_fiscal': 'Responsabilidad fiscal',
              'email_factura_electronica': 'Correo factura electrónica'
            };
            return `• ${fieldNames[field] || field}`;
          }).join('\n')}`);
        }
      }
      return;
    }

    try {
      setSaving(true);
      
      // Concatenar nombre completo
      const nombre = [
        formData.primer_nombre,
        formData.segundo_nombre,
        formData.primer_apellido,
        formData.segundo_apellido
      ].filter(Boolean).join(' ');

      const dataToSave = {
        ...formData,
        nombre
      };

      await clientService.updateClient(clientId, dataToSave);
      alert('Cliente actualizado exitosamente');
      onClientUpdated();
      onClose();
    } catch (error) {
      console.error('Error updating client:', error);
      alert('Error al actualizar el cliente');
    } finally {
      setSaving(false);
    }
  };

  // Renderizar pestaña activa
  const renderTabContent = () => {
    switch (activeTab) {
      case 1:
        return renderInformacionCliente();
      case 2:
        return renderDatosContables();
      case 3:
        return renderDatosComerciales();
      default:
        return null;
    }
  };

  // Renderizar Pestaña 1: Información Cliente
  const renderInformacionCliente = () => (
    <div className="space-y-6">
      {/* Uploader de RUT - movido al inicio */}
      <div className="border-b pb-6">
        <div className="flex items-center space-x-2 mb-4">
          <FiUpload className="h-5 w-5 text-lime-600" />
          <h3 className="text-lg font-medium text-gray-900">Actualizar con RUT</h3>
        </div>
        <RUTUploader 
          onDataExtracted={handleRUTDataExtracted}
          onError={handleRUTError}
        />
      </div>

      {/* Nombres */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Primer Nombre *
          </label>
          <input
            type="text"
            value={formData.primer_nombre || ''}
            onChange={(e) => handleInputChange('primer_nombre', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.primer_nombre ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.primer_nombre && (
            <p className="mt-1 text-sm text-red-600">{errors.primer_nombre}</p>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Segundo Nombre
          </label>
          <input
            type="text"
            value={formData.segundo_nombre || ''}
            onChange={(e) => handleInputChange('segundo_nombre', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          />
        </div>
      </div>

      {/* Apellidos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Primer Apellido *
          </label>
          <input
            type="text"
            value={formData.primer_apellido || ''}
            onChange={(e) => handleInputChange('primer_apellido', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.primer_apellido ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.primer_apellido && (
            <p className="mt-1 text-sm text-red-600">{errors.primer_apellido}</p>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Segundo Apellido
          </label>
          <input
            type="text"
            value={formData.segundo_apellido || ''}
            onChange={(e) => handleInputChange('segundo_apellido', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          />
        </div>
      </div>

      {/* Tipo Documento, Documento y Dígito Verificación */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Tipo Documento {formData.enviar_sag && <span className="text-red-500">*</span>}
          </label>
          <select
            value={formData.tipo_documento || ''}
            onChange={(e) => handleInputChange('tipo_documento', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.tipo_documento ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Seleccionar tipo</option>
            {dropdownOptions.documentsTypes
              .filter(type => type.tipo)
              .map(type => (
                <option key={type.tipo} value={type.tipo}>
                  {type.nombre}
                </option>
              ))}
          </select>
          {errors.tipo_documento && (
            <p className="mt-1 text-sm text-red-600">{errors.tipo_documento}</p>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Documento *
          </label>
          <input
            type="number"
            value={formData.documento || ''}
            onChange={(e) => handleInputChange('documento', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.documento ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.documento && (
            <p className="mt-1 text-sm text-red-600">{errors.documento}</p>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Dígito Verificación
          </label>
          <input
            type="number"
            value={formData.digito_verificacion || ''}
            onChange={(e) => handleInputChange('digito_verificacion', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          />
        </div>
      </div>

      {/* Teléfono y Correo */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Teléfono {formData.enviar_sag && <span className="text-red-500">*</span>}
          </label>
          <input
            type="text"
            value={formData.telefono_principal || ''}
            onChange={(e) => handleInputChange('telefono_principal', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.telefono_principal ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.telefono_principal && (
            <p className="mt-1 text-sm text-red-600">{errors.telefono_principal}</p>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Correo {formData.enviar_sag && <span className="text-red-500">*</span>}
          </label>
          <input
            type="email"
            value={formData.email || ''}
            onChange={(e) => handleInputChange('email', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.email ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email}</p>
          )}
        </div>
      </div>

      {/* Género y Naturaleza */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Género
          </label>
          <select
            value={formData.genero || ''}
            onChange={(e) => handleInputChange('genero', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          >
            <option value="">Seleccionar género</option>
            <option value="F">Femenino</option>
            <option value="M">Masculino</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Naturaleza {formData.enviar_sag && <span className="text-red-500">*</span>}
          </label>
          <select
            value={formData.naturaleza || ''}
            onChange={(e) => handleInputChange('naturaleza', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.naturaleza ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Seleccionar naturaleza</option>
            <option value="N">Natural</option>
            <option value="J">Jurídica</option>
          </select>
          {errors.naturaleza && (
            <p className="mt-1 text-sm text-red-600">{errors.naturaleza}</p>
          )}
        </div>
      </div>

      {/* Ubicación */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            País
          </label>
          <select
            value={formData.country_code || ''}
            onChange={(e) => handleInputChange('country_code', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          >
            <option value="">Seleccionar país</option>
            {dropdownOptions.countries.map(country => (
              <option key={country.ss_cod_pais} value={country.ss_cod_pais}>
                {country.ss_nom_pais}
              </option>
            ))}
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Departamento
          </label>
          <select
            value={formData.department_code || ''}
            onChange={(e) => handleInputChange('department_code', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
            disabled={!formData.country_code}
          >
            <option value="">Seleccionar departamento</option>
            {dropdownOptions.departments.map(dept => (
              <option key={dept.id} value={dept.code}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ciudad
          </label>
          <select
            value={formData.ciudad || ''}
            onChange={(e) => handleInputChange('ciudad', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
            disabled={!formData.department_code}
          >
            <option value="">Seleccionar ciudad</option>
            {dropdownOptions.cities.map(city => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dirección */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Dirección
        </label>
        <textarea
          value={formData.direccion || ''}
          onChange={(e) => handleInputChange('direccion', e.target.value)}
          rows="3"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
        />
      </div>


      {/* Opciones adicionales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Envío Información
          </label>
          <select
            value={formData.envio_informacion !== null && formData.envio_informacion !== undefined ? formData.envio_informacion.toString() : ''}
            onChange={(e) => handleInputChange('envio_informacion', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          >
            <option value="">Seleccionar</option>
            <option value="1">Sí</option>
            <option value="0">No</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Habeas Data
          </label>
          <select
            value={formData.habeas_data !== null && formData.habeas_data !== undefined ? formData.habeas_data.toString() : ''}
            onChange={(e) => handleInputChange('habeas_data', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          >
            <option value="">Seleccionar</option>
            <option value="1">Sí</option>
            <option value="0">No</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Origen de Clientes
          </label>
          <select
            value={formData.origen || ''}
            onChange={(e) => handleInputChange('origen', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          >
            <option value="">Seleccionar origen</option>
            {dropdownOptions.origins.map(origin => (
              <option key={origin.id} value={origin.id}>
                {origin.origen}
              </option>
            ))}
          </select>
        </div>
      </div>

    </div>
  );

  // Renderizar Pestaña 2: Datos Contables
  const renderDatosContables = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Correo Factura Electrónica
        </label>
        <input
          type="email"
          value={formData.email_factura_electronica || ''}
          onChange={(e) => handleInputChange('email_factura_electronica', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Es Retenedor Fuente
          </label>
          <select
            value={formData.es_retenedor_fuente || ''}
            onChange={(e) => handleInputChange('es_retenedor_fuente', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          >
            <option value="">Seleccionar</option>
            <option value="S">Sí</option>
            <option value="N">No</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Retención Fuente
          </label>
          <select
            value={formData.retencion_fuente || ''}
            onChange={(e) => handleInputChange('retencion_fuente', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          >
            <option value="">Seleccionar tipo</option>
            {dropdownOptions.tiposRetencion.map(tipo => (
              <option key={tipo.id} value={tipo.id}>
                {tipo.tipo}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Responsabilidad Fiscal
          </label>
          <select
            value={formData.responsabilidad_fiscal || ''}
            onChange={(e) => handleInputChange('responsabilidad_fiscal', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          >
            <option value="">Seleccionar responsabilidad</option>
            {dropdownOptions.tiposRespFiscal.map(tipo => (
              <option key={tipo.id} value={tipo.id}>
                {tipo.tipo}
              </option>
            ))}
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            IVA
          </label>
          <select
            value={formData.iva || ''}
            onChange={(e) => handleInputChange('iva', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500"
          >
            <option value="">Seleccionar</option>
            <option value="S">Sí</option>
            <option value="N">No</option>
          </select>
        </div>
      </div>
    </div>
  );

  // Renderizar Pestaña 3: Datos Comerciales
  const renderDatosComerciales = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Actividad Comercial {formData.enviar_sag && <span className="text-red-500">*</span>}
        </label>
        <select
          value={formData.actividad_comercial || ''}
          onChange={(e) => handleInputChange('actividad_comercial', e.target.value)}
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
            errors.actividad_comercial ? 'border-red-500' : 'border-gray-300'
          }`}
        >
          <option value="">Seleccionar actividad</option>
          {dropdownOptions.actividadesComerciales && Array.isArray(dropdownOptions.actividadesComerciales) && dropdownOptions.actividadesComerciales.map(actividad => (
            <option key={actividad.id} value={actividad.id}>
              {actividad.tipo}
            </option>
          ))}
        </select>
        {errors.actividad_comercial && (
          <p className="mt-1 text-sm text-red-600">{errors.actividad_comercial}</p>
        )}
      </div>

      {/* Checkbox para envío a SAG */}
      <div className="border-t pt-6">
        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            id="enviar_sag_edit"
            checked={formData.enviar_sag}
            onChange={(e) => handleInputChange('enviar_sag', e.target.checked)}
            className="h-4 w-4 text-lime-600 focus:ring-lime-500 border-gray-300 rounded"
          />
          <label htmlFor="enviar_sag_edit" className="text-sm font-medium text-gray-700">
            Enviar cliente a SAG
          </label>
        </div>
        <p className="mt-2 text-sm text-gray-500">
          Al marcar esta opción, los campos marcados con * se vuelven obligatorios para el envío a SAG.
        </p>
      </div>
    </div>
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            Editar Cliente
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
            <span>Información Cliente</span>
          </button>
          <button
            onClick={() => setActiveTab(2)}
            className={`flex-1 px-4 py-3 text-sm font-medium flex items-center justify-center space-x-2 ${
              activeTab === 2
                ? 'text-lime-600 border-b-2 border-lime-600 bg-lime-50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <FiCreditCard className="h-4 w-4" />
            <span>Datos Contables</span>
          </button>
          <button
            onClick={() => setActiveTab(3)}
            className={`flex-1 px-4 py-3 text-sm font-medium flex items-center justify-center space-x-2 ${
              activeTab === 3
                ? 'text-lime-600 border-b-2 border-lime-600 bg-lime-50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <FiBriefcase className="h-4 w-4" />
            <span>Datos Comerciales</span>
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
            renderTabContent()
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-lime-600 border border-transparent rounded-md hover:bg-lime-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lime-500 disabled:opacity-50 flex items-center space-x-2"
          >
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b border-white"></div>
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <FiSave className="h-4 w-4" />
                <span>Guardar</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditClientModal;
