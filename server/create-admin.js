import bcrypt from 'bcryptjs';
import { query } from './config/db.js';

async function createAdminUser() {
  try {
    console.log('🔧 Creando usuario admin...');
    
    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash('admin123', 12);
    
    // Insertar usuario admin
    const result = await query(`
      INSERT INTO users (full_name, email, password, document, document_type, state, tipo_usuario, job_id) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      'Administrador',
      'admin@crm.com',
      hashedPassword,
      '12345678',
      'CC',
      'active',
      'admin',
      1
    ]);
    
    console.log('✅ Usuario admin creado exitosamente!');
    console.log('📧 Email: admin@crm.com');
    console.log('🔑 Contraseña: admin123');
    
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      console.log('ℹ️ El usuario admin ya existe.');
    } else {
      console.error('❌ Error creando usuario:', error.message);
    }
  }
}

createAdminUser();
