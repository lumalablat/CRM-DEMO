import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Cargar variables de entorno
dotenv.config();

async function addDescuentoFieldToProducts() {
  let connection;
  
  try {
    // Crear conexión a la base de datos
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'luma_demo'
    });

    console.log('🔗 Conectado a la base de datos');

    // Verificar si el campo ya existe
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'products_quotes' AND COLUMN_NAME = 'descuento'
    `, [process.env.DB_NAME || 'luma_demo']);

    if (columns.length > 0) {
      console.log('✅ El campo descuento ya existe en la tabla products_quotes');
      return;
    }

    // Agregar el campo descuento
    console.log('🔧 Agregando campo descuento a la tabla products_quotes...');
    
    await connection.execute(`
      ALTER TABLE products_quotes 
      ADD COLUMN descuento DECIMAL(10,2) DEFAULT 0.00 AFTER total_price
    `);

    console.log('✅ Campo descuento agregado exitosamente a la tabla products_quotes');

    // Verificar que se agregó correctamente
    const [newColumns] = await connection.execute(`
      SELECT COLUMN_NAME, DATA_TYPE, COLUMN_DEFAULT 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'products_quotes' AND COLUMN_NAME = 'descuento'
    `, [process.env.DB_NAME || 'luma_demo']);

    if (newColumns.length > 0) {
      console.log('✅ Verificación exitosa:', newColumns[0]);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('ℹ️  El campo descuento ya existe en la tabla products_quotes');
    } else {
      throw error;
    }
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexión cerrada');
    }
  }
}

// Ejecutar la función
addDescuentoFieldToProducts()
  .then(() => {
    console.log('🎉 Migración completada exitosamente');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Error en la migración:', error);
    process.exit(1);
  });










