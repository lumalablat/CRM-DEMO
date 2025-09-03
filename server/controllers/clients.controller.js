import { query } from '../config/db.js';

export async function getClients(req, res) {
  try {
    const { page = 1, limit = 20, search = '', dateFrom = '', dateTo = '' } = req.query;
    
    // Ensure proper integer conversion
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 20));
    const offsetNum = (pageNum - 1) * limitNum;
    
    // Fix the WHERE clause for AWS RDS structure - deleted_at is VARCHAR, check for empty or NULL
    let whereClause = 'WHERE (deleted_at IS NULL OR deleted_at = "" OR deleted_at = "NULL")';
    const params = [];
    
    if (search && search.trim()) {
      whereClause += ' AND (nombre LIKE ? OR documento LIKE ? OR email LIKE ?)';
      params.push(`%${search.trim()}%`, `%${search.trim()}%`, `%${search.trim()}%`);
    }
    
    if (dateFrom && dateTo) {
      whereClause += ' AND created_at BETWEEN ? AND ?';
      params.push(dateFrom, dateTo);
    }
    
    // First get the count
    const countSql = `SELECT COUNT(*) as total FROM clients ${whereClause}`;
    const [countResult] = await query(countSql, params);
    
    // Get statistics for all clients (not filtered by search or date)
    const statsSql = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN estado = 1 THEN 1 END) as activos,
        COUNT(CASE WHEN naturaleza = 'Juridica' AND estado = 1 THEN 1 END) as empresas,
        COUNT(CASE WHEN naturaleza = 'Natural' AND estado = 1 THEN 1 END) as personas
      FROM clients 
      WHERE (deleted_at IS NULL OR deleted_at = "" OR deleted_at = "NULL")
    `;
    const [statsResult] = await query(statsSql, []);
    
    // Then get the data with hardcoded LIMIT and OFFSET - FIXED: INNER JOIN with cities table
    const dataSql = `
      SELECT 
        clients.*,
        c2.name as ciudad_nombre
      FROM clients 
      INNER JOIN cities c2 ON c2.id = clients.ciudad
      ${whereClause} 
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
