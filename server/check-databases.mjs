import { query } from './config/db.js';

try {
  const dbs = await query('SHOW DATABASES');
  console.log('Bases de datos disponibles:');
  dbs.forEach(db => console.log(`- ${db.Database}`));
} catch (error) {
  console.error('Error:', error.message);
}
