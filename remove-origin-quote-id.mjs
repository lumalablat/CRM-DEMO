import mysql from './server/node_modules/mysql2/promise.js';
import dotenv from './server/node_modules/dotenv/lib/main.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, 'server', '.env') });

const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
  multipleStatements: true
};

async function removeDuplicateField() {
  let connection;
  
  try {
    console.log('🔧 Conectando a la base de datos...');
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ Conexión establecida');
    
    const sqlFilePath = join(__dirname, 'database', 'remove_origin_quote_id.sql');
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');
    
    console.log('🗑️ Eliminando campo duplicado origin_quote_id...');
    console.log('✅ Usaremos el campo original: origin_quote');
    
    await connection.query(sqlContent);
    
    console.log('\n✅ Campo origin_quote_id eliminado exitosamente');
    console.log('✅ Campo origin_quote configurado correctamente');
    
    // Verificar resultado
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_COMMENT
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME = 'quotes'
      AND COLUMN_NAME IN ('origin_quote', 'origin_quote_id')
      ORDER BY COLUMN_NAME
    `, [dbConfig.database]);
    
    console.log('\n📋 Campos actuales en tabla quotes:');
    columns.forEach(col => {
      console.log(`  ✅ ${col.COLUMN_NAME}: ${col.DATA_TYPE} (${col.IS_NULLABLE === 'NO' ? 'NOT NULL' : 'NULL'})`);
      if (col.COLUMN_COMMENT) {
        console.log(`     ${col.COLUMN_COMMENT}`);
      }
    });
    
    if (columns.length === 1 && columns[0].COLUMN_NAME === 'origin_quote') {
      console.log('\n✅ Limpieza exitosa: Solo origin_quote existe');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    if (connection) await connection.end();
  }
}

removeDuplicateField();


