import { query } from './config/db.js';

try {
  const users = await query('SELECT id, email, password FROM users');
  console.log('Usuarios existentes:');
  users.forEach(user => console.log(`- ID: ${user.id}, Email: ${user.email}, Password: ${user.password ? '***' : 'NULL'}`));
} catch (error) {
  console.error('Error:', error.message);
}
