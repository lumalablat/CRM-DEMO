import { query } from '../config/db.js';
import bcrypt from 'bcryptjs';

export async function getUsers(req, res) {
  try {
    const { page = 1, limit = 20, search = '', dateFrom = '', dateTo = '' } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE deleted_at IS NULL';
    const params = [];
    
    if (search) {
      whereClause += ' AND (full_name LIKE ? OR email LIKE ? OR document LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    
    if (dateFrom && dateTo) {
      whereClause += ' AND created_at BETWEEN ? AND ?';
      params.push(dateFrom, dateTo);
    }
    
    const countSql = `SELECT COUNT(*) as total FROM users ${whereClause}`;
    const dataSql = `
      SELECT u.*, j.name as job_name 
      FROM users u 
      LEFT JOIN jobs j ON u.job_id = j.id 
      ${whereClause} 
      ORDER BY u.created_at DESC 
      LIMIT ? OFFSET ?
    `;
    
    const [countResult] = await query(countSql, params);
    const users = await query(dataSql, [...params, parseInt(limit), offset]);
    
    res.json({
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.total,
        pages: Math.ceil(countResult.total / limit)
      }
    });
  } catch (error) {
    console.error('Error getting users:', error);
    res.status(500).json({ message: 'Error al obtener usuarios' });
  }
}

export async function getUser(req, res) {
  try {
    const { id } = req.params;
    const users = await query(`
      SELECT u.*, j.name as job_name 
      FROM users u 
      LEFT JOIN jobs j ON u.job_id = j.id 
      WHERE u.id = ? AND u.deleted_at IS NULL
    `, [id]);
    
    if (users.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    
    res.json(users[0]);
  } catch (error) {
    console.error('Error getting user:', error);
    res.status(500).json({ message: 'Error al obtener usuario' });
  }
}

export async function createUser(req, res) {
  try {
    const { 
      full_name, 
      email, 
      password, 
      document, 
      document_type, 
      mobile, 
      job_id,
      state = 'active'
    } = req.body;
    
    if (!full_name || !email || !password) {
      return res.status(400).json({ message: 'Nombre, email y contraseña son requeridos' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 12);
    
    const result = await query(`
      INSERT INTO users (full_name, email, password, document, document_type, mobile, job_id, state, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [full_name, email, hashedPassword, document, document_type, mobile, job_id, state, req.user.id]);
    
    res.status(201).json({ 
      message: 'Usuario creado exitosamente',
      id: result.insertId 
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ message: 'Error al crear usuario' });
  }
}

export async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { 
      full_name, 
      email, 
      document, 
      document_type, 
      mobile, 
      job_id,
      state 
    } = req.body;
    
    const result = await query(`
      UPDATE users 
      SET full_name = ?, email = ?, document = ?, document_type = ?, mobile = ?, job_id = ?, state = ?, updated_by = ?
      WHERE id = ? AND deleted_at IS NULL
    `, [full_name, email, document, document_type, mobile, job_id, state, req.user.id, id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    
    res.json({ message: 'Usuario actualizado exitosamente' });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ message: 'Error al actualizar usuario' });
  }
}

export async function deleteUser(req, res) {
  try {
    const { id } = req.params;
    
    const result = await query(`
      UPDATE users SET deleted_at = NOW(), updated_by = ? WHERE id = ? AND deleted_at IS NULL
    `, [req.user.id, id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    
    res.json({ message: 'Usuario eliminado exitosamente' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Error al eliminar usuario' });
  }
}
