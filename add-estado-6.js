import { query } from './server/config/db.js';

async function addEstado6() {
  try {
    console.log('Agregando estado 6 a la tabla quote_status...');
    
    // Agregar estado 6
    await query(`
      INSERT IGNORE INTO quote_status (id, estado, descripcion, color) VALUES
      (6, 'Nueva', 'Cotización recién creada', '#3B82F6')
    `);
    
    console.log('✅ Estado 6 agregado exitosamente');
    
    // Verificar que se agregó
    const result = await query('SELECT * FROM quote_status WHERE id = 6');
    console.log('Estado 6:', result[0]);
    
  } catch (error) {
    console.error('❌ Error agregando estado 6:', error);
  }
}

addEstado6();
