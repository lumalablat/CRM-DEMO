import { query } from '../config/db.js';
import * as XLSX from 'xlsx';
import sagIntegrationService from '../services/sagIntegrationService.js';

// Función para detectar cambios relevantes en la edición de clientes
function detectChanges(original, updated) {
  // Campos relevantes para la detección de cambios (excluimos campos de auditoría)
  const relevantFields = [
    'actividad_comercial', 'ciudad', 'naturaleza', 'tipo_documento', 'documento',
    'digito_verificacion', 'primer_nombre', 'segundo_nombre', 'primer_apellido',
    'segundo_apellido', 'nombre', 'direccion', 'tipo_tercero', 'centro_costo',
    'telefono_principal', 'telefono_alterno', 'email', 'email_factura_electronica',
    'forma_pago', 'es_retenedor_fuente', 'retencion_fuente', 'responsabilidad_fiscal',
    'precio_venta', 'url', 'habeas_data', 'iva', 'origen', 'estado',
    'tipo_cliente', 'cupo_maximo', 'genero', 'envio_informacion', 'estado_civil',
    'fecha_nacimiento', 'edad'
  ];

  for (const field of relevantFields) {
    if (updated.hasOwnProperty(field)) {
      const originalValue = original[field];
      const updatedValue = updated[field];
      
      // Normalizar valores para comparación
      const normalizedOriginal = normalizeValue(originalValue);
      const normalizedUpdated = normalizeValue(updatedValue);
      
      if (normalizedOriginal !== normalizedUpdated) {
        console.log(`🔍 Cambio detectado en ${field}: "${normalizedOriginal}" → "${normalizedUpdated}"`);
        return true;
      }
    }
  }
  
  return false;
}

// Función helper para normalizar valores para comparación
function normalizeValue(value) {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  
  if (typeof value === 'string') {
    return value.trim().toLowerCase();
  }
  
  return String(value);
}

// Función helper para construir filtros
function buildFiltersAndParams(search, dateFrom, dateTo, ciudad, naturaleza) {
  // Determinar si necesitamos JOIN con cities
  const needsCitiesJoin = search && search.trim();
  
    let baseWhereClause = 'WHERE 1=1'; // Mostrar todos los clientes (activos e inactivos)
    const params = [];
    const searchParams = [];
    
  // Búsqueda global - incluye Cliente, Correo, Ciudad, Teléfono y Documento
    if (search && search.trim()) {
      const searchTerm = search.trim().toLowerCase();
      baseWhereClause += ` AND (
        LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(clients.nombre, 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u')) LIKE ? OR 
        LOWER(clients.email) LIKE ? OR 
        LOWER(clients.telefono_principal) LIKE ? OR 
        CAST(clients.documento AS CHAR) LIKE ? OR 
      LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(cities.name, 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u')) LIKE ?
    )`;
    
      const normalizedSearchTerm = searchTerm
        .replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i')
        .replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/ñ/g, 'n');
      
    for (let i = 0; i < 5; i++) {
        searchParams.push(`%${normalizedSearchTerm}%`);
      }
      params.push(...searchParams);
    }
    
    if (dateFrom && dateTo) {
      baseWhereClause += ' AND clients.created_at BETWEEN ? AND ?';
      params.push(dateFrom, dateTo);
    }
    
  if (ciudad && ciudad.trim()) {
    const ciudades = ciudad.split(',').map(c => c.trim()).filter(c => c);
    if (ciudades.length > 0) {
      // Los valores de ciudad son dane_codes (pueden ser strings o números)
      baseWhereClause += ` AND clients.ciudad IN (${ciudades.map(() => '?').join(',')})`;
      params.push(...ciudades);
    }
  }
  
  if (naturaleza && naturaleza.trim()) {
    baseWhereClause += ' AND clients.naturaleza = ?';
    params.push(naturaleza);
  }
  

  return { baseWhereClause, params, needsCitiesJoin };
}

// Obtener un cliente específico por ID
export async function getClient(req, res) {
  try {
    const { id } = req.params;
    const clients = await query(`
      SELECT 
        clients.*,
        cities.name as ciudad_nombre,
        documents_types.nombre as tipo_documento_nombre,
        act_comerciales_clientes.tipo as actividad_comercial_nombre,
        origin.tipo as origen_tipo,
        origin.origen as origen_nombre
      FROM clients 
      LEFT JOIN cities ON clients.ciudad = cities.dane_code 
      LEFT JOIN documents_types ON clients.tipo_documento = documents_types.tipo
      LEFT JOIN act_comerciales_clientes ON clients.actividad_comercial = act_comerciales_clientes.id
      LEFT JOIN origin ON clients.origen COLLATE utf8mb4_unicode_ci = origin.tipo COLLATE utf8mb4_unicode_ci
      WHERE clients.id = ?
    `, [id]);
    
    if (clients.length === 0) {
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }
    
    
    res.json(clients[0]);
  } catch (error) {
    console.error('Error getting client:', error);
    res.status(500).json({ message: 'Error al obtener cliente' });
  }
}

export async function getClients(req, res) {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '', 
      dateFrom = '', 
      dateTo = '',
      // Nuevos filtros
      ciudad = '',
      naturaleza = ''
    } = req.query;
    
    // Ensure proper integer conversion
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 10));
    const offsetNum = (pageNum - 1) * limitNum;
    
    // Construir filtros y parámetros usando la función helper
    const { baseWhereClause, params, needsCitiesJoin } = buildFiltersAndParams(search, dateFrom, dateTo, ciudad, naturaleza);
    
    // Para conteo y estadísticas, usar JOIN solo cuando sea necesario
    const countFromClause = needsCitiesJoin 
      ? 'FROM clients LEFT JOIN cities ON clients.ciudad = cities.dane_code' 
      : 'FROM clients';
    
    // Para datos, SIEMPRE hacer JOIN con cities, act_comerciales_clientes y documents_types para mostrar nombres
    const dataFromClause = 'FROM clients LEFT JOIN cities ON clients.ciudad = cities.dane_code LEFT JOIN act_comerciales_clientes ON clients.actividad_comercial = act_comerciales_clientes.id LEFT JOIN documents_types ON clients.tipo_documento = documents_types.tipo';
    
    // Obtener conteo total
    const countSql = `
      SELECT COUNT(*) as total 
      ${countFromClause}
      ${baseWhereClause}
    `;
    const [countResult] = await query(countSql, params);
    
    // Obtener estadísticas dinámicas
    const statsSql = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN clients.estado = 1 THEN 1 END) as activos,
        COUNT(CASE WHEN clients.naturaleza = 'J' AND clients.estado = 1 THEN 1 END) as empresas,
        COUNT(CASE WHEN clients.naturaleza = 'N' AND clients.estado = 1 THEN 1 END) as personas
      ${countFromClause}
      ${baseWhereClause}
    `;
    
    const [statsResult] = await query(statsSql, params);
    
    // Obtener los datos con paginación - SIEMPRE incluir ciudad_nombre, actividad_comercial_nombre y tipo_documento_nombre
    const selectFields = 'clients.*, cities.name as ciudad_nombre, act_comerciales_clientes.tipo as actividad_comercial_nombre, documents_types.nombre as tipo_documento_nombre';
    
    const dataSql = `
      SELECT 
        ${selectFields}
      ${dataFromClause}
      ${baseWhereClause} 
      ORDER BY clients.nombre ASC 
      LIMIT ${limitNum} OFFSET ${offsetNum}
    `;
    
    const clients = await query(dataSql, params);
    
    
    res.json({
      data: clients,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: countResult.total,
        pages: Math.ceil(countResult.total / limitNum)
      },
      stats: {
        total: statsResult.total || 0,
        activos: statsResult.activos || 0,
        empresas: statsResult.empresas || 0,
        personas: statsResult.personas || 0
      }
    });
  } catch (error) {
    console.error('Error getting clients:', error);
    console.error('SQL Error details:', {
      code: error.code,
      errno: error.errno,
      sqlState: error.sqlState,
      sqlMessage: error.sqlMessage
    });
    res.status(500).json({ 
      message: 'Error al obtener clientes',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

// Función para validar caracteres especiales en nombres
function validateNameFields(clientData) {
  const nameFields = ['primer_nombre', 'segundo_nombre', 'primer_apellido', 'segundo_apellido'];
  const specialCharsRegex = /[^a-zA-Z0-9\s]/;
  const errors = [];

  nameFields.forEach(field => {
    if (clientData[field] && specialCharsRegex.test(clientData[field])) {
      errors.push(`${field.replace('_', ' ')} no puede contener caracteres especiales (@, #, $, %, &, etc.)`);
    }
  });

  return errors;
}

// Crear un nuevo cliente
export async function createClient(req, res) {
  try {
    const clientData = req.body;
    console.log('🆕 Creating new client with data:', JSON.stringify(clientData, null, 2));
    
    // Validar caracteres especiales en nombres
    const nameValidationErrors = validateNameFields(clientData);
    if (nameValidationErrors.length > 0) {
      return res.status(400).json({
        message: 'Errores de validación',
        errors: nameValidationErrors
      });
    }

    // Validar campos requeridos
    if (!clientData.primer_nombre || !clientData.primer_apellido || !clientData.documento) {
      return res.status(400).json({
        message: 'Los campos primer_nombre, primer_apellido y documento son requeridos'
      });
    }

    // Verificar si el documento ya existe
    const existingClient = await query(
      'SELECT id FROM clients WHERE documento = ? AND (deleted_at IS NULL OR deleted_at = "" OR deleted_at = "NULL")',
      [clientData.documento]
    );

    if (existingClient.length > 0) {
      return res.status(400).json({
        message: 'Ya existe un cliente con este número de documento'
      });
    }

    // Asegurar que el estado sea 1 (activo) para nuevos clientes
    clientData.estado = 1;
    
    // CORRECCIONES DE GUARDADO:
    
    // 1. Campo naturaleza: Ya viene como 'N' o 'J' desde el frontend
    // (No necesita conversión)
    
    // 2. Campo digito_verificacion: Si está vacío, guardar como NULL
    if (clientData.digito_verificacion === '' || clientData.digito_verificacion === undefined) {
      clientData.digito_verificacion = null;
    }
    
    // 3. Campo tipo_documento: Ya viene como código desde el frontend (ej: 'C', 'NIT', etc.)
    // (No necesita conversión - se guarda directamente el código)
    
    // 4. Campo tipo_tercero: Lógica basada en naturaleza
    if (clientData.naturaleza === 'J') {
      clientData.tipo_tercero = 'N';
    } else if (clientData.naturaleza === 'N') {
      clientData.tipo_tercero = 'C';
    }
    
    // 5. Campo es_retenedor_fuente: Ya viene como 'S' o 'N' desde el frontend
    // (No necesita conversión)
    
    // 6. Campo iva: Ya viene como 'S' o 'N' desde el frontend
    // (No necesita conversión)
    
    // 7. Campo origen: Obtener el tipo desde origin
    if (clientData.origen) {
      const [originData] = await query('SELECT tipo FROM origin WHERE id = ?', [clientData.origen]);
      if (originData) {
        clientData.origen = originData.tipo;
      }
    }
    
    // 8. Campo forma_pago: Establecer siempre en 1
    clientData.forma_pago = 1;
    
    // 9. Campo habeas_data: Establecer siempre en 1
    clientData.habeas_data = 1;
    
    // 10. Campos predeterminados para nuevos clientes
    clientData.precio_venta = 1;
    clientData.iva = 1;
    clientData.tipo_cliente = 101;
    clientData.cupo_maximo = 9999999999;
    
    // 11. Campos de auditoría: Obtener usuario logueado del token
    if (req.user && req.user.id) {
      clientData.created_by = req.user.id;
      clientData.updated_by = req.user.id;
    }
    
    // Filtrar solo los campos válidos de la tabla clients
    const validFields = [
      'actividad_comercial', 'ciudad', 'naturaleza', 'tipo_documento', 'documento',
      'digito_verificacion', 'primer_nombre', 'segundo_nombre', 'primer_apellido',
      'segundo_apellido', 'nombre', 'direccion', 'tipo_tercero', 'centro_costo',
      'telefono_principal', 'telefono_alterno', 'email', 'email_factura_electronica',
      'forma_pago', 'es_retenedor_fuente', 'retencion_fuente', 'responsabilidad_fiscal',
      'precio_venta', 'url', 'habeas_data', 'iva', 'origen', 'estado',
      'tipo_cliente', 'cupo_maximo', 'genero', 'envio_informacion', 'estado_civil',
      'fecha_nacimiento', 'edad', 'rut', 'created_by', 'updated_by'
    ];
    
    const filteredData = {};
    validFields.forEach(field => {
      if (clientData[field] !== undefined && (clientData[field] !== '' || field === 'digito_verificacion')) {
        filteredData[field] = clientData[field];
      }
    });
    
    console.log('🧹 Filtered data for database:', JSON.stringify(filteredData, null, 2));
    
    // Construir la consulta de inserción dinámicamente
    const fields = Object.keys(filteredData);
    const values = Object.values(filteredData);
    const placeholders = fields.map(() => '?').join(', ');
    
    const insertSql = `
      INSERT INTO clients (${fields.join(', ')}, created_at, updated_at)
      VALUES (${placeholders}, NOW(), NOW())
    `;
    
    console.log('📝 Insert SQL:', insertSql);
    console.log('📊 Values:', values);
    
    const result = await query(insertSql, values);
    const newClientId = result.insertId;
    
    // Responder inmediatamente al cliente
    res.status(201).json({ 
      message: 'Cliente creado exitosamente',
      id: newClientId 
    });

    // Integración SAG en segundo plano (no bloquea la respuesta)
    if (req.user) {
      const userIp = req.ip || req.connection.remoteAddress;
      
      // Ejecutar en background sin esperar
      sagIntegrationService.integrateNewClient(newClientId, req.user, userIp)
        .then(result => {
          console.log(`✅ Integración SAG completada para cliente ${newClientId}: ${result.status}`);
        })
        .catch(error => {
          console.error(`❌ Error en integración SAG para cliente ${newClientId}:`, error.message);
        });
    }
  } catch (error) {
    console.error('Error creating client:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ message: 'Ya existe un cliente con este documento' });
    } else {
    res.status(500).json({ message: 'Error al crear cliente' });
    }
  }
}

// Actualizar un cliente existente
export async function updateClient(req, res) {
  try {
    const { id } = req.params;
    const clientData = req.body;
    
    // Obtener datos originales del cliente para detectar cambios
    const [originalClient] = await query('SELECT * FROM clients WHERE id = ?', [id]);
    if (!originalClient) {
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }
    
    // Validar caracteres especiales en nombres
    const nameValidationErrors = validateNameFields(clientData);
    if (nameValidationErrors.length > 0) {
      return res.status(400).json({
        message: 'Errores de validación',
        errors: nameValidationErrors
      });
    }

    // Verificar si el documento ya existe en otro cliente (si se está actualizando)
    if (clientData.documento) {
      const existingClient = await query(
        'SELECT id FROM clients WHERE documento = ? AND id != ? AND (deleted_at IS NULL OR deleted_at = "" OR deleted_at = "NULL")',
        [clientData.documento, id]
      );

      if (existingClient.length > 0) {
        return res.status(400).json({
          message: 'Ya existe otro cliente con este número de documento'
        });
      }
    }
    
    // CORRECCIONES DE GUARDADO:
    
    // 1. Campo naturaleza: Ya viene como 'N' o 'J' desde el frontend
    // (No necesita conversión)
    
    // 2. Campo digito_verificacion: Si está vacío, guardar como NULL
    if (clientData.digito_verificacion === '' || clientData.digito_verificacion === undefined) {
      clientData.digito_verificacion = null;
    }
    
    // 3. Campo tipo_documento: Ya viene como código desde el frontend (ej: 'C', 'NIT', etc.)
    // (No necesita conversión - se guarda directamente el código)
    
    // 4. Campo tipo_tercero: Lógica basada en naturaleza
    if (clientData.naturaleza === 'J') {
      clientData.tipo_tercero = 'N';
    } else if (clientData.naturaleza === 'N') {
      clientData.tipo_tercero = 'C';
    }
    
    // 5. Campo es_retenedor_fuente: Ya viene como 'S' o 'N' desde el frontend
    // (No necesita conversión)
    
    // 6. Campo iva: Ya viene como 'S' o 'N' desde el frontend
    // (No necesita conversión)
    
    // 7. Campo origen: Obtener el tipo desde origin
    if (clientData.origen) {
      const [originData] = await query('SELECT tipo FROM origin WHERE id = ?', [clientData.origen]);
      if (originData) {
        clientData.origen = originData.tipo;
      }
    }
    
    // 8. Campo forma_pago: Establecer siempre en 1
    clientData.forma_pago = 1;
    
    // 9. Campo habeas_data: Establecer siempre en 1
    clientData.habeas_data = 1;
    
    // 10. Campos predeterminados para actualización de clientes
    clientData.precio_venta = 1;
    clientData.iva = 1;
    clientData.tipo_cliente = 101;
    clientData.cupo_maximo = 9999999999;
    
    // 11. Campos de auditoría: Obtener usuario logueado del token
    if (req.user && req.user.id) {
      clientData.updated_by = req.user.id;
    }
    
    // Filtrar solo los campos válidos de la tabla clients
    const validFields = [
      'actividad_comercial', 'ciudad', 'naturaleza', 'tipo_documento', 'documento',
      'digito_verificacion', 'primer_nombre', 'segundo_nombre', 'primer_apellido',
      'segundo_apellido', 'nombre', 'direccion', 'tipo_tercero', 'centro_costo',
      'telefono_principal', 'telefono_alterno', 'email', 'email_factura_electronica',
      'forma_pago', 'es_retenedor_fuente', 'retencion_fuente', 'responsabilidad_fiscal',
      'precio_venta', 'url', 'habeas_data', 'iva', 'origen', 'estado',
      'tipo_cliente', 'cupo_maximo', 'genero', 'envio_informacion', 'estado_civil',
      'fecha_nacimiento', 'edad', 'rut', 'created_by', 'updated_by'
    ];
    
    const filteredData = {};
    validFields.forEach(field => {
      if (clientData[field] !== undefined && (clientData[field] !== '' || field === 'digito_verificacion')) {
        filteredData[field] = clientData[field];
      }
    });
    
    // Agregar updated_at
    filteredData.updated_at = new Date();
    
    console.log('🧹 Filtered data for update:', JSON.stringify(filteredData, null, 2));
    
    // Construir la consulta de actualización dinámicamente
    const fields = Object.keys(filteredData);
    const values = Object.values(filteredData);
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    
    const updateSql = `
      UPDATE clients 
      SET ${setClause}
      WHERE id = ?
    `;
    
    const result = await query(updateSql, [...values, id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }

    // Detectar cambios para determinar si mostrar advertencia SAG
    const hasChanges = detectChanges(originalClient, filteredData);
    
    res.json({ 
      message: 'Cliente actualizado exitosamente',
      hasChanges: hasChanges,
      requiresSagSync: hasChanges // Indica si se requiere sincronización manual con SAG
    });
  } catch (error) {
    console.error('Error updating client:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ message: 'Ya existe un cliente con este documento' });
    } else {
    res.status(500).json({ message: 'Error al actualizar cliente' });
    }
  }
}


// Obtener ciudades únicas para filtros
export async function getCities(req, res) {
  try {
    console.log('🔍 Debug - Obteniendo ciudades...');
    
    // Obtener ciudades de clientes existentes
    let cities = await query(`
      SELECT DISTINCT c.dane_code as id, c.name 
      FROM cities c
      INNER JOIN clients cl ON c.dane_code = cl.ciudad
      WHERE cl.ciudad IS NOT NULL 
        AND (cl.deleted_at IS NULL OR cl.deleted_at = '' OR cl.deleted_at = 'NULL')
        AND c.name IS NOT NULL
        AND TRIM(c.name) != ''
      ORDER BY c.name ASC
    `);
    
    console.log('🔍 Debug - Ciudades de clientes encontradas:', cities.length);
    
    // Si no hay ciudades de clientes, obtener todas las ciudades disponibles
    if (cities.length === 0) {
      console.log('🔍 Debug - No se encontraron ciudades de clientes, obteniendo todas las ciudades...');
      cities = await query(`
        SELECT DISTINCT c.dane_code as id, c.name 
        FROM cities c
        WHERE c.name IS NOT NULL
          AND TRIM(c.name) != ''
        ORDER BY c.name ASC
        LIMIT 100
      `);
      console.log('🔍 Debug - Ciudades alternativas encontradas:', cities.length);
    }
    
    console.log('🔍 Debug - Ciudades encontradas en BD:', cities.length);
    console.log('🔍 Debug - Primeras 5 ciudades:', cities.slice(0, 5));
    
    // Filtrar y validar en el servidor también
    const validCities = cities
      .filter(city => city && city.name && typeof city.name === 'string' && city.name.trim())
      .map(city => ({ 
        name: city.name.trim(), 
        value: city.id, // Usar el ID para el filtro
        id: city.id 
      }));
    
    console.log('🔍 Debug - Ciudades válidas después del filtro:', validCities.length);
    console.log('🔍 Debug - Primeras 3 ciudades válidas:', validCities.slice(0, 3));
    
    res.json({
      success: true,
      data: validCities
    });
  } catch (error) {
    console.error('Error getting cities:', error);
    res.status(500).json({ message: 'Error al obtener ciudades' });
  }
}

// Exportar clientes a Excel
export async function exportClients(req, res) {
  try {
    const { 
      search = '', 
      dateFrom = '', 
      dateTo = '',
      ciudad = '',
      naturaleza = ''
    } = req.query;
    
    // Reutilizar la misma lógica de filtros que getClients
    const { baseWhereClause, params } = buildFiltersAndParams(search, dateFrom, dateTo, ciudad, naturaleza);
    
    // Limitar exportación a máximo 10,000 registros por seguridad
    const countSql = `SELECT COUNT(*) as total FROM clients ${baseWhereClause}`;
    const [countResult] = await query(countSql, params);
    
    if (countResult.total > 10000) {
      return res.status(400).json({ 
        message: 'Demasiados registros para exportar. Máximo 10,000 registros permitidos.',
        total: countResult.total 
      });
    }
    
    // Obtener todos los datos para exportar - SIEMPRE con nombres de ciudades, actividades comerciales y tipos de documento
    const exportFromClause = 'FROM clients LEFT JOIN cities ON clients.ciudad = cities.dane_code LEFT JOIN departments ON cities.department_code = departments.code LEFT JOIN countries ON departments.country_code = countries.code LEFT JOIN act_comerciales_clientes ON clients.actividad_comercial = act_comerciales_clientes.id LEFT JOIN documents_types ON clients.tipo_documento = documents_types.tipo';
    const exportSql = `
      SELECT 
        clients.nombre as 'Nombre/Razón Social',
        clients.documento as 'Documento',
        documents_types.nombre as 'Tipo Documento',
        clients.naturaleza as 'Naturaleza',
        clients.genero as 'Género',
        clients.email as 'Correo Electrónico',
        clients.email_factura_electronica as 'Email Factura Electrónica',
        clients.telefono_principal as 'Teléfono Principal',
        clients.telefono_alterno as 'Teléfono Alterno',
        countries.name as 'País',
        departments.name as 'Departamento',
        cities.name as 'Ciudad',
        clients.direccion as 'Dirección',
        act_comerciales_clientes.tipo as 'Actividad Comercial',
        clients.forma_pago as 'Forma de Pago',
        clients.cupo_maximo as 'Cupo Máximo',
        clients.origen as 'Origen',
        DATE_FORMAT(clients.created_at, '%d/%m/%Y %H:%i') as 'Fecha Registro',
        DATE_FORMAT(clients.updated_at, '%d/%m/%Y %H:%i') as 'Última Actualización'
      ${exportFromClause}
      ${baseWhereClause} 
      ORDER BY clients.nombre ASC
    `;
    
    const clients = await query(exportSql, params);
    
    // Crear libro de trabajo Excel
    const workbook = XLSX.utils.book_new();
    
    // Hoja principal con datos de clientes
    const worksheet = XLSX.utils.json_to_sheet(clients);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Clientes');
    
    // Hoja de metadatos
    const metadata = [
      ['Reporte de Clientes - Fokuss CRM'],
      [''],
      ['Fecha de Generación:', new Date().toLocaleString('es-ES')],
      ['Total de Registros:', clients.length],
      [''],
      ['Filtros Aplicados:'],
      ['Búsqueda:', search || 'Ninguna'],
      ['Fecha Desde:', dateFrom || 'No especificada'],
      ['Fecha Hasta:', dateTo || 'No especificada'],
      ['Ciudad:', ciudad || 'Todas'],
      ['Naturaleza:', naturaleza || 'Todas']
    ];
    
    const metadataWorksheet = XLSX.utils.aoa_to_sheet(metadata);
    XLSX.utils.book_append_sheet(workbook, metadataWorksheet, 'Información');
    
    // Generar buffer del archivo Excel
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    // Configurar headers para descarga
    const filename = `Clientes_Fokuss_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', excelBuffer.length);
    
    // Enviar archivo
    res.send(excelBuffer);
    
  } catch (error) {
    console.error('Error exporting clients:', error);
    res.status(500).json({ message: 'Error al exportar clientes' });
  }
}

// Obtener países
export async function getCountries(req, res) {
  try {
    const countries = await query(`
      SELECT ss_cod_pais, ss_nom_pais 
      FROM countries 
      ORDER BY ss_nom_pais ASC
    `);
    res.json(countries);
  } catch (error) {
    console.error('Error fetching countries:', error);
    res.status(500).json({ message: 'Error al obtener países' });
  }
}

// Obtener departamentos por país
export async function getDepartments(req, res) {
  try {
    const { countryCode } = req.params;
    console.log('🏛️ Backend: Getting departments for country:', countryCode);
    
    const departments = await query(`
      SELECT id, code, name 
      FROM departments 
      WHERE country_code = ? 
      ORDER BY name ASC
    `, [countryCode]);
    
    console.log('🏛️ Backend: Found departments:', departments.length, departments.slice(0, 3));
    res.json(departments);
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({ message: 'Error al obtener departamentos' });
  }
}

// Obtener ciudades por departamento
export async function getCitiesByDepartment(req, res) {
  try {
    const { departmentCode } = req.params;
    console.log('🏙️ Backend: Getting cities for department:', departmentCode);
    
    const cities = await query(`
      SELECT dane_code as id, name 
      FROM cities 
      WHERE department_code = ? 
      ORDER BY name ASC
    `, [departmentCode]);
    
    console.log('🏙️ Backend: Found cities:', cities.length, cities.slice(0, 3));
    res.json(cities);
  } catch (error) {
    console.error('Error fetching cities by department:', error);
    res.status(500).json({ message: 'Error al obtener ciudades' });
  }
}

// Obtener información de país y departamento basado en dane_code de ciudad
export async function getCityLocationInfo(req, res) {
  try {
    const { daneCode } = req.params;
    console.log('🌍 Backend: Getting location info for city dane_code:', daneCode);
    
    const locationInfo = await query(`
      SELECT 
        c.dane_code as city_dane_code,
        c.name as city_name,
        c.department_code,
        d.name as department_name,
        d.country_code,
        co.ss_nom_pais as country_name
      FROM cities c
      LEFT JOIN departments d ON c.department_code = d.code
      LEFT JOIN countries co ON d.country_code = co.ss_cod_pais
      WHERE c.dane_code = ?
    `, [daneCode]);
    
    if (locationInfo.length === 0) {
      return res.status(404).json({ message: 'Ciudad no encontrada' });
    }
    
    console.log('🌍 Backend: Found location info:', locationInfo[0]);
    res.json(locationInfo[0]);
  } catch (error) {
    console.error('Error fetching city location info:', error);
    res.status(500).json({ message: 'Error al obtener información de ubicación' });
  }
}

// Obtener tipos de documentos
export async function getDocumentsTypes(req, res) {
  try {
    const documentsTypes = await query(`
      SELECT tipo, nombre 
      FROM documents_types 
      ORDER BY nombre ASC
    `);
    res.json(documentsTypes);
  } catch (error) {
    console.error('Error fetching documents types:', error);
    res.status(500).json({ message: 'Error al obtener tipos de documentos' });
  }
}

// Obtener orígenes
export async function getOrigins(req, res) {
  try {
    const origins = await query(`
      SELECT id, tipo, origen 
      FROM origin 
      WHERE deleted_at IS NULL OR deleted_at = ''
      ORDER BY origen ASC
    `);
    res.json(origins);
  } catch (error) {
    console.error('Error fetching origins:', error);
    res.status(500).json({ message: 'Error al obtener orígenes' });
  }
}

// Obtener tipos de retención
export async function getTiposRetencion(req, res) {
  try {
    const tipos = await query(`
      SELECT id, tipo 
      FROM tipos_retencion 
      ORDER BY tipo ASC
    `);
    res.json(tipos);
  } catch (error) {
    console.error('Error fetching tipos retencion:', error);
    res.status(500).json({ message: 'Error al obtener tipos de retención' });
  }
}

// Obtener tipos de responsabilidad fiscal
export async function getTiposRespFiscal(req, res) {
  try {
    const tipos = await query(`
      SELECT id, tipo 
      FROM tipos_resp_fiscal 
      ORDER BY tipo ASC
    `);
    res.json(tipos);
  } catch (error) {
    console.error('Error fetching tipos resp fiscal:', error);
    res.status(500).json({ message: 'Error al obtener tipos de responsabilidad fiscal' });
  }
}

// Obtener centros de costo
export async function getCostCenters(req, res) {
  try {
    const costCenters = await query(`
      SELECT id, nombre 
      FROM cost_center 
      ORDER BY nombre ASC
    `);
    res.json({
      success: true,
      data: costCenters
    });
  } catch (error) {
    console.error('Error fetching cost centers:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener centros de costo',
      error: error.message
    });
  }
}

export async function getActividadesComerciales(req, res) {
  try {
    console.log('💼 Getting actividades comerciales...');
    
    const rows = await query('SELECT * FROM act_comerciales_clientes ORDER BY tipo');
    
    console.log('💼 Actividades comerciales result:', rows);
    res.json(rows);
  } catch (error) {
    console.error('Error getting actividades comerciales:', error);
    res.status(500).json({ message: 'Error al obtener actividades comerciales' });
  }
}


// Función para obtener solo estadísticas básicas (para el sidebar)
export async function getClientsStats(req, res) {
  try {
    console.log('📊 Getting clients stats for sidebar...');
    
    const statsSql = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN estado = 1 THEN 1 ELSE 0 END) as activos,
        SUM(CASE WHEN estado = 1 AND naturaleza = 'J' THEN 1 ELSE 0 END) as empresas,
        SUM(CASE WHEN estado = 1 AND naturaleza = 'N' THEN 1 ELSE 0 END) as personas
      FROM clients 
    `;
    
    const [statsResult] = await query(statsSql);
    
    const stats = {
      total: parseInt(statsResult.total) || 0,
      activos: parseInt(statsResult.activos) || 0,
      empresas: parseInt(statsResult.empresas) || 0,
      personas: parseInt(statsResult.personas) || 0
    };
    
    console.log('📊 Stats result:', stats);
    
    res.json({
      success: true,
      data: stats
    });
    
  } catch (error) {
    console.error('❌ Error getting clients stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener estadísticas de clientes',
      error: error.message
    });
  }
}

// Función para enviar cliente a SAG
export async function sendClientToSAG(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    console.log(`🚀 Enviando cliente ${id} a SAG...`);

    // Obtener los datos del cliente
    const clients = await query('SELECT * FROM clients WHERE id = ?', [id]);
    
    if (!clients || clients.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cliente no encontrado'
      });
    }

    const client = clients[0];

    // Verificar si ya fue enviado a SAG
    if (client.enviado_sag === 1) {
      return res.status(400).json({
        success: false,
        message: 'Este cliente ya fue enviado a SAG'
      });
    }

    // Obtener IP del usuario
    const userIp = req.ip || req.connection.remoteAddress;

    // Enviar a SAG usando el servicio de integración
    const sagResponse = await sagIntegrationService.sendClientToSAG(id, req.user, userIp);

    if (sagResponse.success) {
      // Actualizar el campo enviado_sag a 1
      await query(
        'UPDATE clients SET enviado_sag = 1, updated_at = NOW(), updated_by = ? WHERE id = ?',
        [userId, id]
      );

      console.log(`✅ Cliente ${id} enviado exitosamente a SAG`);

      res.json({
        success: true,
        message: 'Cliente enviado exitosamente a SAG',
        data: {
          clientId: id,
          sagResponse: sagResponse.data
        }
      });
    } else {
      console.error(`❌ Error enviando cliente ${id} a SAG:`, sagResponse.error);
      
      res.status(500).json({
        success: false,
        message: 'Error al enviar cliente a SAG',
        error: sagResponse.error
      });
    }

  } catch (error) {
    console.error('❌ Error en sendClientToSAG:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
}

// Verificar si un cliente puede ser eliminado
export async function canDeleteClient(req, res) {
  try {
    const { id } = req.params;
    
    // Verificar si tiene cotizaciones asociadas
    const quotesCount = await query(`
      SELECT COUNT(*) as count 
      FROM quotes 
      WHERE client_id = ?
    `, [id]);
    
    // Verificar si tiene pedidos asociados
    const ordersCount = await query(`
      SELECT COUNT(*) as count 
      FROM orders 
      WHERE client_id = ?
    `, [id]);
    
    const canDelete = quotesCount[0].count === 0 && ordersCount[0].count === 0;
    
    res.json({
      success: true,
      canDelete,
      quotesCount: quotesCount[0].count,
      ordersCount: ordersCount[0].count,
      reason: canDelete ? null : (quotesCount[0].count > 0 ? 'cotizaciones' : 'pedidos')
    });
    
  } catch (error) {
    console.error('❌ Error verificando si se puede eliminar cliente:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
}

// Eliminar cliente (solo si no tiene cotizaciones o pedidos asociados)
export async function deleteClient(req, res) {
  try {
    const { id } = req.params;
    
    console.log(`🗑️ Intentando eliminar cliente ID: ${id}`);
    
    // Verificar que el cliente existe
    const [client] = await query('SELECT id, nombre FROM clients WHERE id = ?', [id]);
    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Cliente no encontrado'
      });
    }
    
    // Verificar si tiene cotizaciones asociadas
    const quotesCount = await query(`
      SELECT COUNT(*) as count 
      FROM quotes 
      WHERE client_id = ?
    `, [id]);
    
    if (quotesCount[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'No se puede eliminar el cliente porque tiene cotizaciones asociadas',
        canDelete: false,
        reason: 'cotizaciones'
      });
    }
    
    // Verificar si tiene pedidos asociados
    const ordersCount = await query(`
      SELECT COUNT(*) as count 
      FROM orders 
      WHERE client_id = ?
    `, [id]);
    
    if (ordersCount[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'No se puede eliminar el cliente porque tiene pedidos asociados',
        canDelete: false,
        reason: 'pedidos'
      });
    }
    
    // Si llegamos aquí, el cliente se puede eliminar
    // Realizar eliminación física (hard delete)
    const result = await query(`
      DELETE FROM clients 
      WHERE id = ?
    `, [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cliente no encontrado'
      });
    }
    
    console.log(`✅ Cliente ${client.nombre} (ID: ${id}) eliminado físicamente de la base de datos`);
    
    res.json({
      success: true,
      message: 'Cliente eliminado exitosamente',
      deletedClient: {
        id: client.id,
        nombre: client.nombre
      }
    });
    
  } catch (error) {
    console.error('❌ Error eliminando cliente:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
}