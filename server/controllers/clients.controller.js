import { query } from '../config/db.js';

export async function getClients(req, res) {
  try {
    const { page = 1, limit = 10, search = '', dateFrom = '', dateTo = '' } = req.query;
    
    // Ensure proper integer conversion
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 10));
    const offsetNum = (pageNum - 1) * limitNum;
    
    // Base WHERE clause for both queries
    let baseWhereClause = 'WHERE (clients.deleted_at IS NULL OR clients.deleted_at = "" OR clients.deleted_at = "NULL")';
    const params = [];
    const searchParams = [];
    
    // 🔧 BUG FIX #1: BÚSQUEDA GLOBAL EN TODOS LOS CAMPOS (Case-insensitive + sin acentos)
    if (search && search.trim()) {
      const searchTerm = search.trim().toLowerCase();
      // Búsqueda en TODOS los campos: nombre, documento, email, teléfono, ciudad, naturaleza, estado
      baseWhereClause += ` AND (
        LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(clients.nombre, 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u')) LIKE ? OR 
        LOWER(clients.documento) LIKE ? OR 
        LOWER(clients.email) LIKE ? OR 
        LOWER(clients.telefono_principal) LIKE ? OR 
        LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(c2.name, 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u')) LIKE ? OR 
        LOWER(clients.naturaleza) LIKE ? OR 
        LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(clients.direccion, 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u')) LIKE ? OR
        (clients.estado = 1 AND 'activo' LIKE ?) OR 
        (clients.estado = 0 AND 'inactivo' LIKE ?)
      )`;
      
      // Normalizar término de búsqueda (quitar acentos)
      const normalizedSearchTerm = searchTerm
        .replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i')
        .replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/ñ/g, 'n');
      
      // Agregar parámetros para la búsqueda (9 campos)
      for (let i = 0; i < 9; i++) {
        searchParams.push(`%${normalizedSearchTerm}%`);
      }
      params.push(...searchParams);
    }
    
    if (dateFrom && dateTo) {
      baseWhereClause += ' AND clients.created_at BETWEEN ? AND ?';
      params.push(dateFrom, dateTo);
    }
    
    // 🔧 BUG FIX #2: COUNT CON JOIN PARA RESULTADOS CORRECTOS
    const countSql = `
      SELECT COUNT(*) as total 
      FROM clients 
      INNER JOIN cities c2 ON c2.id = clients.ciudad
      ${baseWhereClause}
    `;
    const [countResult] = await query(countSql, params);
    
    // 🔧 BUG FIX #3: ESTADÍSTICAS DINÁMICAS BASADAS EN BÚSQUEDA
    const statsSql = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN clients.estado = 1 THEN 1 END) as activos,
        COUNT(CASE WHEN clients.naturaleza = 'Juridica' AND clients.estado = 1 THEN 1 END) as empresas,
        COUNT(CASE WHEN clients.naturaleza = 'Natural' AND clients.estado = 1 THEN 1 END) as personas
      FROM clients 
      INNER JOIN cities c2 ON c2.id = clients.ciudad
      ${baseWhereClause}
    `;
    const [statsResult] = await query(statsSql, params);
    
    // Obtener los datos con paginación
    const dataSql = `
      SELECT 
        clients.*,
        c2.name as ciudad_nombre
      FROM clients 
      INNER JOIN cities c2 ON c2.id = clients.ciudad
      ${baseWhereClause} 
      ORDER BY clients.created_at DESC 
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
