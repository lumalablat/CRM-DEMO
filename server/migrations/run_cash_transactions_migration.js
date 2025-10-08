import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

async function runMigration() {
  let connection;
  
  try {
    console.log('🔗 Conectando a la base de datos...');
    
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ssl: {
        rejectUnauthorized: false
      }
    });

    console.log('✅ Conexión establecida');

    console.log('📝 Creando tabla cash_transactions...');
    
    const sqlScriptPath = path.join(__dirname, 'create_cash_transactions_table.sql');
    const sqlScript = readFileSync(sqlScriptPath, 'utf8');

    await connection.query(sqlScript);
    
    console.log('✅ Tabla creada correctamente');

    // Verificar la tabla
    console.log('\n📋 Verificando estructura de la tabla:');
    const [columns] = await connection.query('DESCRIBE cash_transactions');
    console.table(columns);

  } catch (error) {
    console.error('❌ Error durante la migración:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexión cerrada');
    }
  }
}

runMigration();

