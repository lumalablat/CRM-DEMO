import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Cargar variables de entorno
dotenv.config({ path: join(__dirname, '.env') });

async function createCashReceiptsTable() {
  let connection;
  
  try {
    console.log('📊 Conectando a la base de datos...');
    
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      multipleStatements: true
    });

    console.log('✅ Conexión establecida');
    
    // Leer el archivo SQL
    const sqlScript = readFileSync(
      join(__dirname, '..', 'database', 'create_cash_receipts_table.sql'),
      'utf8'
    );

    console.log('📝 Ejecutando script SQL...');
    
    const [results] = await connection.query(sqlScript);
    
    console.log('✅ Script ejecutado exitosamente');
    
    // Verificar que la tabla se creó
    const [tables] = await connection.query("SHOW TABLES LIKE 'cash_receipts'");
    
    if (tables.length > 0) {
      console.log('✅ Tabla cash_receipts creada/verificada correctamente');
      
      // Mostrar estructura de la tabla
      const [columns] = await connection.query('DESCRIBE cash_receipts');
      console.log('\n📋 Estructura de la tabla cash_receipts:');
      columns.forEach(col => {
        console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''} ${col.Key ? `[${col.Key}]` : ''}`);
      });
    } else {
      console.log('❌ La tabla cash_receipts no se pudo crear');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.sql) {
      console.error('📝 SQL que causó el error:', error.sql);
    }
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n👋 Conexión cerrada');
    }
  }
}

createCashReceiptsTable();

