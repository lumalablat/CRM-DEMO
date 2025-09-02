import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { query } from '../config/db.js';
import { sendPasswordResetEmail, sendPasswordChangedEmail } from '../services/emailService.js';

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email y contraseña son requeridos' });
    }

    const users = await query('SELECT * FROM users WHERE email = ? AND deleted_at IS NULL', [email]);
    const user = users[0];

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        full_name: user.full_name,
        roles: ['admin'] // TODO: Get from roles table
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        roles: ['admin']
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Error en el servidor' });
  }
}

export async function logout(req, res) {
  res.json({ message: 'Sesión cerrada exitosamente' });
}

export async function verify(req, res) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ valid: true, user: payload });
  } catch (error) {
    res.status(401).json({ valid: false, message: 'Token inválido' });
  }
}

// Función para solicitar recuperación de contraseña
export async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email es requerido' });
    }

    // Verificar si el usuario existe
    const users = await query('SELECT * FROM users WHERE email = ? AND deleted_at IS NULL', [email]);
    const user = users[0];

    if (!user) {
      // Por seguridad, no revelamos si el email existe o no
      return res.json({ message: 'Si el email existe en nuestro sistema, recibirás un enlace de recuperación' });
    }

    // Generar token único
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hora

    // Guardar token en la base de datos
    await query(
      'INSERT INTO password_reset_tokens (email, token, expires_at) VALUES (?, ?, ?)',
      [email, resetToken, expiresAt]
    );

    // Construir URL de recuperación
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;

    // Enviar email
    await sendPasswordResetEmail(email, resetToken, resetUrl);

    res.json({ message: 'Si el email existe en nuestro sistema, recibirás un enlace de recuperación' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Error en el servidor' });
  }
}

// Función para resetear contraseña
export async function resetPassword(req, res) {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      return res.status(400).json({ message: 'Token y nueva contraseña son requeridos' });
    }

    // Verificar token válido y no expirado
    const tokens = await query(
      'SELECT * FROM password_reset_tokens WHERE token = ? AND expires_at > NOW() AND used = FALSE',
      [token]
    );
    
    const resetToken = tokens[0];
    
    if (!resetToken) {
      return res.status(400).json({ message: 'Token inválido o expirado' });
    }

    // Verificar que el usuario existe
    const users = await query('SELECT * FROM users WHERE email = ? AND deleted_at IS NULL', [resetToken.email]);
    const user = users[0];

    if (!user) {
      return res.status(400).json({ message: 'Usuario no encontrado' });
    }

    // Encriptar nueva contraseña
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Actualizar contraseña del usuario
    await query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, user.id]);

    // Marcar token como usado
    await query('UPDATE password_reset_tokens SET used = TRUE WHERE id = ?', [resetToken.id]);

    // Enviar email de confirmación
    try {
      await sendPasswordChangedEmail(user.email, user.full_name);
    } catch (emailError) {
      console.error('Error enviando email de confirmación:', emailError);
      // No fallamos la operación si el email falla
    }

    res.json({ message: 'Contraseña actualizada exitosamente' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Error en el servidor' });
  }
}

// Función para cambiar contraseña (usuario autenticado)
export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id; // Viene del middleware de autenticación
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Contraseña actual y nueva contraseña son requeridas' });
    }

    // Obtener usuario actual
    const users = await query('SELECT * FROM users WHERE id = ? AND deleted_at IS NULL', [userId]);
    const user = users[0];

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    // Verificar contraseña actual
    if (!(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(400).json({ message: 'Contraseña actual incorrecta' });
    }

    // Encriptar nueva contraseña
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Actualizar contraseña
    await query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId]);

    // Enviar email de confirmación
    try {
      await sendPasswordChangedEmail(user.email, user.full_name);
    } catch (emailError) {
      console.error('Error enviando email de confirmación:', emailError);
    }

    res.json({ message: 'Contraseña actualizada exitosamente' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Error en el servidor' });
  }
}
