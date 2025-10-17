import React, { useState, useEffect } from 'react';
import { clientService } from '../services/api';
import { FiX, FiSave, FiUser, FiCreditCard, FiBriefcase, FiUpload } from 'react-icons/fi';
import RUTUploader from './RUTUploader';

const NewClientModal = ({ isOpen, onClose, onClientCreated }) => {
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
    alert('RUT procesado exitosamente. Los campos se han llenado automáticamente. Revisa y edita si es necesario.');
  };

  // Función para manejar errores del RUT
  const handleRUTError = (error) => {
    console.error('❌ Error procesando RUT:', error);
    setRutData(null);
  };

  // Cargar datos iniciales cuando se abre el modal
  useEffect(() => {
    if (isOpen) {
      loadDropdownOptions();
      // Resetear formulario
      setFormData({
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
        email_factura_electronica: '',
        es_retenedor_fuente: '',
        retencion_fuente: '',
        responsabilidad_fiscal: '',
        iva: '',
        actividad_comercial: '',
        enviar_sag: false
      });
      setActiveTab(1);
      setErrors({});
    }
  }, [isOpen]);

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

      setDropdownOptions({
        countries: countries?.data || [],
        documentsTypes: documentsTypes?.data || [],
        origins: origins?.data || [],
        tiposRetencion: tiposRetencion?.data || [],
        tiposRespFiscal: tiposRespFiscal?.data || [],
        costCenters: costCenters?.data || [],
        actividadesComerciales: actividadesComerciales?.data || [],
        departments: [],
        cities: []
      });
    } catch (error) {
      console.error('Error loading dropdown options:', error);
      // En caso de error, asegurar que todos los arrays estén inicializados
      setDropdownOptions({
        countries: [],
        documentsTypes: [],
        origins: [],
        tiposRetencion: [],
        tiposRespFiscal: [],
        costCenters: [],
        actividadesComerciales: [],
        departments: [],
        cities: []
      });
    }
  };

  // Cargar departamentos por país
  const loadDepartments = async (countryCode) => {
    try {
      console.log('🏛️ Loading departments for country:', countryCode);
      const response = await clientService.getDepartments(countryCode);
      console.log('🏛️ Departments response:', response.data);
      setDropdownOptions(prev => ({
        ...prev,
        departments: response.data || []
      }));
    } catch (error) {
      console.error('Error loading departments:', error);
    }
  };

  // Cargar ciudades por departamento
  const loadCities = async (departmentCode) => {
    try {
      console.log('🏙️ Loading cities for department:', departmentCode);
      const response = await clientService.getCitiesByDepartment(departmentCode);
      console.log('🏙️ Cities response:', response.data);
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
    // Validación de caracteres especiales en nombres
    if (['primer_nombre', 'segundo_nombre', 'primer_apellido', 'segundo_apellido'].includes(field)) {
      const specialCharsRegex = /[^a-zA-Z0-9\s]/;
      if (specialCharsRegex.test(value)) {
        setErrors(prev => ({
          ...prev,
          [field]: 'No se permiten caracteres especiales (@, #, $, %, &, etc.)'
        }));
      } else {
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors[field];
          return newErrors;
        });
      }
    }

    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Limpiar error del campo
    if (errors[field] && !['primer_nombre', 'segundo_nombre', 'primer_apellido', 'segundo_apellido'].includes(field)) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }

    // Manejar dependencias de dropdowns
    if (field === 'country_code') {
      console.log('🌍 Country changed to:', value);
      setFormData(prev => ({
        ...prev,
        department_code: '',
        ciudad: ''
      }));
      if (value) {
        loadDepartments(value);
      }
    } else if (field === 'department_code') {
      console.log('🏛️ Department changed to:', value);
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
    if (!formData.documento.trim()) {
      newErrors.documento = 'El documento es requerido';
    }
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'El email no es válido';
    }

    // Validar caracteres especiales en nombres
    const nameFields = ['primer_nombre', 'segundo_nombre', 'primer_apellido', 'segundo_apellido'];
    const specialCharsRegex = /[^a-zA-Z0-9\s]/;
    nameFields.forEach(field => {
      if (formData[field] && specialCharsRegex.test(formData[field])) {
        newErrors[field] = 'No se permiten caracteres especiales (@, #, $, %, &, etc.)';
      }
    });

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

  // Guardar cliente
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
        nombre,
        estado: 1 // Activo por defecto
      };

      console.log('🚀 Sending client data to backend:', JSON.stringify(dataToSave, null, 2));
      await clientService.createClient(dataToSave);
      alert('Cliente creado exitosamente');
      onClientCreated();
      onClose();
    } catch (error) {
      console.error('Error creating client:', error);
      if (error.response?.data?.message) {
        alert(`Error: ${error.response.data.message}`);
      } else {
        alert('Error al crear cliente');
      }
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
          <h3 className="text-lg font-medium text-gray-900">Subir RUT</h3>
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
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.segundo_nombre ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.segundo_nombre && (
            <p className="mt-1 text-sm text-red-600">{errors.segundo_nombre}</p>
          )}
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
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.segundo_apellido ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.segundo_apellido && (
            <p className="mt-1 text-sm text-red-600">{errors.segundo_apellido}</p>
          )}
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
            value={formData.documento}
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
            value={formData.digito_verificacion}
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
            value={formData.telefono_principal}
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
            value={formData.email}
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
            País {formData.enviar_sag && <span className="text-red-500">*</span>}
          </label>
          <select
            value={formData.country_code || ''}
            onChange={(e) => handleInputChange('country_code', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.country_code ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Seleccionar país</option>
            {dropdownOptions.countries.map(country => (
              <option key={country.ss_cod_pais} value={country.ss_cod_pais}>
                {country.ss_nom_pais}
              </option>
            ))}
          </select>
          {errors.country_code && (
            <p className="mt-1 text-sm text-red-600">{errors.country_code}</p>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Departamento {formData.enviar_sag && <span className="text-red-500">*</span>}
          </label>
          <select
            value={formData.department_code || ''}
            onChange={(e) => handleInputChange('department_code', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.department_code ? 'border-red-500' : 'border-gray-300'
            }`}
            disabled={!formData.country_code}
          >
            <option value="">Seleccionar departamento</option>
            {dropdownOptions.departments.map(dept => (
              <option key={dept.id} value={dept.code}>
                {dept.name}
              </option>
            ))}
          </select>
          {errors.department_code && (
            <p className="mt-1 text-sm text-red-600">{errors.department_code}</p>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ciudad {formData.enviar_sag && <span className="text-red-500">*</span>}
          </label>
          <select
            value={formData.ciudad || ''}
            onChange={(e) => handleInputChange('ciudad', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.ciudad ? 'border-red-500' : 'border-gray-300'
            }`}
            disabled={!formData.department_code}
          >
            <option value="">Seleccionar ciudad</option>
            {dropdownOptions.cities.map(city => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
          {errors.ciudad && (
            <p className="mt-1 text-sm text-red-600">{errors.ciudad}</p>
          )}
        </div>
      </div>

      {/* Dirección */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Dirección {formData.enviar_sag && <span className="text-red-500">*</span>}
        </label>
        <textarea
          value={formData.direccion}
          onChange={(e) => handleInputChange('direccion', e.target.value)}
          rows="3"
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
            errors.direccion ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        {errors.direccion && (
          <p className="mt-1 text-sm text-red-600">{errors.direccion}</p>
        )}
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
            value={formData.origen}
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
          Correo Factura Electrónica {formData.enviar_sag && <span className="text-red-500">*</span>}
        </label>
        <input
          type="email"
          value={formData.email_factura_electronica}
          onChange={(e) => handleInputChange('email_factura_electronica', e.target.value)}
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
            errors.email_factura_electronica ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        {errors.email_factura_electronica && (
          <p className="mt-1 text-sm text-red-600">{errors.email_factura_electronica}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Es Retenedor Fuente {formData.enviar_sag && <span className="text-red-500">*</span>}
          </label>
          <select
            value={formData.es_retenedor_fuente}
            onChange={(e) => handleInputChange('es_retenedor_fuente', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.es_retenedor_fuente ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Seleccionar</option>
            <option value="S">Sí</option>
            <option value="N">No</option>
          </select>
          {errors.es_retenedor_fuente && (
            <p className="mt-1 text-sm text-red-600">{errors.es_retenedor_fuente}</p>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Retención Fuente
          </label>
          <select
            value={formData.retencion_fuente}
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
            Responsabilidad Fiscal {formData.enviar_sag && <span className="text-red-500">*</span>}
          </label>
          <select
            value={formData.responsabilidad_fiscal}
            onChange={(e) => handleInputChange('responsabilidad_fiscal', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 ${
              errors.responsabilidad_fiscal ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Seleccionar responsabilidad</option>
            {dropdownOptions.tiposRespFiscal.map(tipo => (
              <option key={tipo.id} value={tipo.id}>
                {tipo.tipo}
              </option>
            ))}
          </select>
          {errors.responsabilidad_fiscal && (
            <p className="mt-1 text-sm text-red-600">{errors.responsabilidad_fiscal}</p>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            IVA
          </label>
          <select
            value={formData.iva}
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
          value={formData.actividad_comercial}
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
            id="enviar_sag"
            checked={formData.enviar_sag}
            onChange={(e) => handleInputChange('enviar_sag', e.target.checked)}
            className="h-4 w-4 text-lime-600 focus:ring-lime-500 border-gray-300 rounded"
          />
          <label htmlFor="enviar_sag" className="text-sm font-medium text-gray-700">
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
            Nuevo Cliente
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

export default NewClientModal;