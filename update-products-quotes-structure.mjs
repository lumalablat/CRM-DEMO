import { query } from './server/config/db.js';

async function updateProductsQuotesStructure() {
  try {
    console.log('🔧 Actualizando estructura de products_quotes...');
    
    // Paso 1: Agregar el campo parent_id
    console.log('📝 Agregando campo parent_id...');
    await query(`
      ALTER TABLE products_quotes 
      ADD COLUMN parent_id INT NULL AFTER id,
      ADD INDEX idx_parent_id (parent_id)
    `);
    console.log('✅ Campo parent_id agregado');
    
    // Paso 2: Agregar foreign key constraint
    console.log('🔗 Agregando foreign key constraint...');
    await query(`
      ALTER TABLE products_quotes 
      ADD CONSTRAINT fk_products_quotes_parent 
      FOREIGN KEY (parent_id) REFERENCES products_quotes(id) 
      ON DELETE CASCADE ON UPDATE CASCADE
    `);
    console.log('✅ Foreign key constraint agregado');
    
    // Paso 3: Renombrar product_description a notes
    console.log('📝 Renombrando product_description a notes...');
    await query(`
      ALTER TABLE products_quotes 
      CHANGE COLUMN product_description notes TEXT NULL
    `);
    console.log('✅ Campo renombrado a notes');
    
    // Paso 4: Agregar comentarios
    console.log('📝 Agregando comentarios...');
    await query(`
      ALTER TABLE products_quotes 
      MODIFY COLUMN parent_id INT NULL COMMENT 'ID del producto padre. NULL para productos principales, valor para componentes/hijos'
    `);
    
    await query(`
      ALTER TABLE products_quotes 
      MODIFY COLUMN notes TEXT NULL COMMENT 'Notas o descripción adicional del producto'
    `);
    console.log('✅ Comentarios agregados');
    
    console.log('🎉 Estructura de products_quotes actualizada exitosamente');
    
  } catch (error) {
    console.error('❌ Error actualizando estructura:', error.message);
    
    // Si el error es porque la columna ya existe, continuar
    if (error.message.includes('Duplicate column name') || 
        error.message.includes('already exists')) {
      console.log('⚠️ Algunos campos ya existen, continuando...');
    } else {
      throw error;
    }
  }
}

// Ejecutar si es llamado directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  updateProductsQuotesStructure().then(() => {
    console.log('🏁 Proceso completado');
    process.exit(0);
  }).catch(error => {
    console.error('💥 Error fatal:', error);
    process.exit(1);
  });
}

export { updateProductsQuotesStructure };
