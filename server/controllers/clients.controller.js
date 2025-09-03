import { query } from '../config/db.js';
import * as XLSX from 'xlsx';

// Función helper para construir filtros
function buildFiltersAndParams(search, dateFrom, dateTo, ciudad, naturaleza, estado) {
  // Determinar si necesitamos JOIN con cities
  const needsCitiesJoin = search && search.trim();
  
  let baseWhereClause = 'WHERE (clients.deleted_at IS NULL OR clients.deleted_at = "" OR clients.deleted_at = "NULL")';
  const params = [];
  const searchParams = [];

  // Búsqueda global
  if (search && search.trim()) {
    const searchTerm = search.trim().toLowerCase();
    baseWhereClause += ` AND (
      LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(clients.nombre, 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u')) LIKE ? OR 
      LOWER(clients.documento) LIKE ? OR 
      LOWER(clients.email) LIKE ? OR 
      LOWER(clients.telefono_principal) LIKE ? OR 
      LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(cities.name, 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u')) LIKE ? OR 
      LOWER(clients.naturaleza) LIKE ? OR 
      LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(clients.direccion, 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u')) LIKE ? OR
      (clients.estado = 1 AND 'activo' LIKE ?) OR 
      (clients.estado = 0 AND 'inactivo' LIKE ?)
    )`;
    
    const normalizedSearchTerm = searchTerm
      .replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i')
      .replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/ñ/g, 'n');
    
    for (let i = 0; i < 9; i++) {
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
      // Los valores de ciudad son IDs numéricos
      const ciudadIds = ciudades.map(c => parseInt(c)).filter(id => !isNaN(id));
      if (ciudadIds.length > 0) {
        baseWhereClause += ` AND clients.ciudad IN (${ciudadIds.map(() => '?').join(',')})`;
        params.push(...ciudadIds);
      }
    }
  }
  
  if (naturaleza && naturaleza.trim()) {
    const naturalezaNormalizada = naturaleza.toLowerCase() === 'natural' ? 'natural' : 
                                 naturaleza.toLowerCase() === 'juridica' ? 'juridica' : naturaleza;
    baseWhereClause += ' AND clients.naturaleza = ?';
    params.push(naturalezaNormalizada);
  }
  
  if (estado && estado.trim()) {
    const estados = estado.split(',').map(e => e.trim()).filter(e => e);
    if (estados.length > 0) {
      // Convertir strings a números para el filtro de estado
      const estadosNumericos = estados.map(e => {
        if (e.toLowerCase() === 'activo') return 1;
        if (e.toLowerCase() === 'inactivo') return 0;
        return parseInt(e) || e; // Si ya es un número o string numérico
      });
      baseWhereClause += ` AND clients.estado IN (${estadosNumericos.map(() => '?').join(',')})`;
      params.push(...estadosNumericos);
    }
  }

  return { baseWhereClause, params, needsCitiesJoin };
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
      naturaleza = '',
      estado = ''
    } = req.query;
    
    // Ensure proper integer conversion
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 10));
    const offsetNum = (pageNum - 1) * limitNum;
    
    // Construir filtros y parámetros usando la función helper
    const { baseWhereClause, params, needsCitiesJoin } = buildFiltersAndParams(search, dateFrom, dateTo, ciudad, naturaleza, estado);
    
    // Para conteo y estadísticas, usar JOIN solo cuando sea necesario
    const countFromClause = needsCitiesJoin 
      ? 'FROM clients LEFT JOIN cities ON clients.ciudad = cities.id' 
      : 'FROM clients';
    
    // Para datos, SIEMPRE hacer JOIN para mostrar nombres de ciudades
    const dataFromClause = 'FROM clients LEFT JOIN cities ON clients.ciudad = cities.id';
    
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
        COUNT(CASE WHEN clients.naturaleza = 'juridica' AND clients.estado = 1 THEN 1 END) as empresas,
        COUNT(CASE WHEN clients.naturaleza = 'natural' AND clients.estado = 1 THEN 1 END) as personas
      ${countFromClause}
      ${baseWhereClause}
    `;
    
    const [statsResult] = await query(statsSql, params);
    
    // Obtener los datos con paginación - SIEMPRE con nombres de ciudades
    const dataSql = `
      SELECT 
        clients.*,
        cities.name as ciudad_nombre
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

export async function getClient(req, res) {
  try {
    const { id } = req.params;
    const clients = await query('SELECT * FROM clients WHERE id = ? AND deleted_at IS NULL', [id]);
    
    if (clients.length === 0) {
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }
    
    res.json(clients[0]);
  } catch (error) {
    console.error('Error getting client:', error);
    res.status(500).json({ message: 'Error al obtener cliente' });
  }
}

export async function createClient(req, res) {
  try {
    const { 
      nombre, 
      documento, 
      email, 
      telefono_principal,
      ciudad,
      direccion,
      tipo_documento = 'CC',
      estado = 'activo'
    } = req.body;
    
    if (!nombre || !documento) {
      return res.status(400).json({ message: 'Nombre y documento son requeridos' });
    }
    
    const result = await query(`
      INSERT INTO clients (nombre, documento, email, telefono_principal, ciudad, direccion, tipo_documento, estado)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [nombre, documento, email, telefono_principal, ciudad, direccion, tipo_documento, estado]);
    
    res.status(201).json({ 
      message: 'Cliente creado exitosamente',
      id: result.insertId 
    });
  } catch (error) {
    console.error('Error creating client:', error);
    res.status(500).json({ message: 'Error al crear cliente' });
  }
}

export async function updateClient(req, res) {
  try {
    const { id } = req.params;
    const { 
      nombre, 
      documento, 
      email, 
      telefono_principal,
      ciudad,
      direccion,
      tipo_documento,
      estado 
    } = req.body;
    
    const result = await query(`
      UPDATE clients 
      SET nombre = ?, documento = ?, email = ?, telefono_principal = ?, ciudad = ?, direccion = ?, tipo_documento = ?, estado = ?
      WHERE id = ? AND deleted_at IS NULL
    `, [nombre, documento, email, telefono_principal, ciudad, direccion, tipo_documento, estado, id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }
    
    res.json({ message: 'Cliente actualizado exitosamente' });
  } catch (error) {
    console.error('Error updating client:', error);
    res.status(500).json({ message: 'Error al actualizar cliente' });
  }
}

export async function deleteClient(req, res) {
  try {
    const { id } = req.params;
    
    const result = await query(`
      UPDATE clients SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL
    `, [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Cliente no encontrado' });
    }
    
    res.json({ message: 'Cliente eliminado exitosamente' });
  } catch (error) {
    console.error('Error deleting client:', error);
    res.status(500).json({ message: 'Error al eliminar cliente' });
  }
}

// Obtener ciudades únicas para filtros
export async function getCities(req, res) {
  try {
    const cities = await query(`
      SELECT DISTINCT c.id, c.name 
      FROM cities c
      INNER JOIN clients cl ON c.id = cl.ciudad
      WHERE cl.ciudad IS NOT NULL 
        AND (cl.deleted_at IS NULL OR cl.deleted_at = '' OR cl.deleted_at = 'NULL')
        AND c.name IS NOT NULL
        AND TRIM(c.name) != ''
      ORDER BY c.name ASC
    `);
    
    // Filtrar y validar en el servidor también
    const validCities = cities
      .filter(city => city && city.name && typeof city.name === 'string' && city.name.trim())
      .map(city => ({ 
        name: city.name.trim(), 
        value: city.id, // Usar el ID para el filtro
        id: city.id 
      }));
    
    res.json(validCities);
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
      naturaleza = '',
      estado = ''
    } = req.query;
    
    // Reutilizar la misma lógica de filtros que getClients
    const { baseWhereClause, params } = buildFiltersAndParams(search, dateFrom, dateTo, ciudad, naturaleza, estado);
    
    // Limitar exportación a máximo 10,000 registros por seguridad
    const countSql = `SELECT COUNT(*) as total FROM clients ${baseWhereClause}`;
    const [countResult] = await query(countSql, params);
    
    if (countResult.total > 10000) {
      return res.status(400).json({ 
        message: 'Demasiados registros para exportar. Máximo 10,000 registros permitidos.',
        total: countResult.total 
      });
    }
    
    // Obtener todos los datos para exportar - SIEMPRE con nombres de ciudades
    const exportFromClause = 'FROM clients LEFT JOIN cities ON clients.ciudad = cities.id';
    const exportSql = `
      SELECT 
        clients.id as 'ID',
        clients.nombre as 'Nombre/Razón Social',
        clients.documento as 'Documento',
        clients.tipo_documento as 'Tipo Documento',
        clients.naturaleza as 'Naturaleza',
        clients.email as 'Correo Electrónico',
        clients.email_factura_electronica as 'Email Factura Electrónica',
        clients.telefono_principal as 'Teléfono Principal',
        clients.telefono_alterno as 'Teléfono Alterno',
        cities.name as 'Ciudad',
        clients.direccion as 'Dirección',
        clients.estado as 'Estado',
        clients.tipo_cliente as 'Tipo Cliente',
        clients.actividad_comercial as 'Actividad Comercial',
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
      ['Naturaleza:', naturaleza || 'Todas'],
      ['Estado:', estado || 'Todos']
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