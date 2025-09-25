import { query } from './server/config/db.js';

async function addDescuentoField() {
  try {
    console.log('🔧 Agregando campo descuento a la tabla products_quotes...');
    
    // Verificar si el campo ya existe
    const checkField = `
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'crm_sistema' 
      AND TABLE_NAME = 'products_quotes' 
      AND COLUMN_NAME = 'descuento'
    `;
    
    const existingField = await query(checkField);
    
    if (existingField.length > 0) {
      console.log('✅ El campo descuento ya existe en la tabla products_quotes');
      return;
    }
    
    // Agregar el campo descuento
    const alterQuery = `
      ALTER TABLE products_quotes 
      ADD COLUMN descuento DECIMAL(10,2) DEFAULT 0.00 AFTER total_price
    `;
    
    await query(alterQuery);
    console.log('✅ Campo descuento agregado exitosamente a la tabla products_quotes');
    
  } catch (error) {
    console.error('❌ Error agregando campo descuento:', error.message);
  }
}

// Ejecutar si se llama directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  addDescuentoField().then(() => {
    console.log('🏁 Proceso completado');
    process.exit(0);
  }).catch(error => {
    console.error('💥 Error fatal:', error);
    process.exit(1);
  });
}

export { addDescuentoField };
