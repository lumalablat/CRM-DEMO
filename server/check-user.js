import { query } from './config/db.js';

async function checkUser() {
  try {
    console.log('🔍 Verificando usuario admin en la base de datos...');
    const users = await query('SELECT id, full_name, email, tipo_usuario FROM users WHERE email = ?', ['admin@crm.com']);
    
    if (users.length > 0) {
      console.log('✅ Usuario admin encontrado:', users[0]);
    } else {
      console.log('❌ Usuario admin no encontrado. Necesitamos crearlo.');
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkUser();
