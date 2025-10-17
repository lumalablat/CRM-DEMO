import { query } from './server/config/db.js';

try {
  const users = await query('SELECT id, email, nombre FROM users LIMIT 5');
  console.log('Usuarios en la base de datos:');
  users.forEach(user => console.log(`- ID: ${user.id}, Email: ${user.email}, Nombre: ${user.nombre}`));
} catch (error) {
  console.error('Error:', error.message);
}
