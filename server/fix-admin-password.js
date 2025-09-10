import bcrypt from 'bcryptjs';
import { query } from './config/db.js';
import dotenv from 'dotenv';

dotenv.config();

async function fixAdminPassword() {
  try {
    console.log('🔍 Verificando usuario admin...');
    
    // Buscar el usuario admin
    const users = await query('SELECT * FROM users WHERE email = ?', ['admin@crm.com']);
    
    if (users.length === 0) {
      console.log('❌ Usuario admin@crm.com no encontrado');
      
      // Crear usuario admin si no existe
      console.log('🆕 Creando usuario admin...');
      const hashedPassword = await bcrypt.hash('admin123', 12);
      
      await query(`
        INSERT INTO users (full_name, email, password, tipo_usuario, created_at, updated_at) 
        VALUES (?, ?, ?, ?, NOW(), NOW())
      `, ['Administrador', 'admin@crm.com', hashedPassword, 0]);
      
      console.log('✅ Usuario admin creado exitosamente');
      console.log('📧 Email: admin@crm.com');
      console.log('🔑 Contraseña: admin123');
      
    } else {
      const user = users[0];
      console.log('✅ Usuario admin encontrado:', {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        tipo_usuario: user.tipo_usuario
      });
      
      // Verificar si la contraseña actual es correcta
      const isCurrentPasswordCorrect = await bcrypt.compare('admin123', user.password);
      
      if (isCurrentPasswordCorrect) {
        console.log('✅ La contraseña actual (admin123) es correcta');
        console.log('🤔 El problema podría ser en el frontend o la API');
      } else {
        console.log('❌ La contraseña actual NO es admin123');
        console.log('🔄 Actualizando contraseña a admin123...');
        
        const newHashedPassword = await bcrypt.hash('admin123', 12);
        await query('UPDATE users SET password = ? WHERE id = ?', [newHashedPassword, user.id]);
        
        console.log('✅ Contraseña actualizada exitosamente');
        console.log('📧 Email: admin@crm.com');
        console.log('🔑 Nueva contraseña: admin123');
      }
    }
    
    // Verificar que la contraseña funcione
    console.log('\n🧪 Probando login...');
    const testUsers = await query('SELECT * FROM users WHERE email = ?', ['admin@crm.com']);
    const testUser = testUsers[0];
    
    if (testUser) {
      const isPasswordCorrect = await bcrypt.compare('admin123', testUser.password);
      if (isPasswordCorrect) {
        console.log('✅ ¡Prueba de login exitosa! Las credenciales funcionan correctamente');
        console.log('\n📋 Credenciales finales:');
        console.log('📧 Email: admin@crm.com');
        console.log('🔑 Contraseña: admin123');
      } else {
        console.log('❌ Error: La prueba de login falló');
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

fixAdminPassword();


