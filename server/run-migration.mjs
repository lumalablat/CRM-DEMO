import { query } from './config/db.js';

async function runMigration() {
  try {
    console.log('🔧 Ejecutando migración de products_quotes...');
    
    // Verificar si el campo parent_id ya existe
    const checkParentId = `
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'products_quotes' 
      AND COLUMN_NAME = 'parent_id'
    `;
    
    const parentIdExists = await query(checkParentId);
    
    if (parentIdExists.length === 0) {
      console.log('📝 Agregando campo parent_id...');
      await query(`
        ALTER TABLE products_quotes 
        ADD COLUMN parent_id INT NULL AFTER id,
        ADD INDEX idx_parent_id (parent_id)
      `);
      console.log('✅ Campo parent_id agregado');
      
      // Agregar foreign key constraint
      console.log('🔗 Agregando foreign key constraint...');
      await query(`
        ALTER TABLE products_quotes 
        ADD CONSTRAINT fk_products_quotes_parent 
        FOREIGN KEY (parent_id) REFERENCES products_quotes(id) 
        ON DELETE CASCADE ON UPDATE CASCADE
      `);
      console.log('✅ Foreign key constraint agregado');
    } else {
      console.log('⚠️ Campo parent_id ya existe');
    }
    
    // Verificar si el campo notes ya existe
    const checkNotes = `
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'products_quotes' 
      AND COLUMN_NAME = 'notes'
    `;
    
    const notesExists = await query(checkNotes);
    
    if (notesExists.length === 0) {
      console.log('📝 Renombrando product_description a notes...');
      await query(`
        ALTER TABLE products_quotes 
        CHANGE COLUMN product_description notes TEXT NULL
      `);
      console.log('✅ Campo renombrado a notes');
    } else {
      console.log('⚠️ Campo notes ya existe');
    }
    
    console.log('🎉 Migración completada exitosamente');
    
  } catch (error) {
    console.error('❌ Error en migración:', error.message);
    throw error;
  }
}

// Ejecutar si es llamado directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  runMigration().then(() => {
    console.log('🏁 Proceso completado');
    process.exit(0);
  }).catch(error => {
    console.error('💥 Error fatal:', error);
    process.exit(1);
  });
}

export { runMigration };
