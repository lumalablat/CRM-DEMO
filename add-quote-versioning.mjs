import mysql from './server/node_modules/mysql2/promise.js';
import dotenv from './server/node_modules/dotenv/lib/main.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Cargar variables de entorno desde la carpeta server
dotenv.config({ path: join(__dirname, 'server', '.env') });

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'crm_sistema',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true
};

async function runMigration() {
  let connection;
  
  try {
    console.log('🔧 Conectando a la base de datos...');
    console.log('📍 Host:', dbConfig.host);
    console.log('📍 Database:', dbConfig.database);
    
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ Conexión establecida exitosamente');
    
    // Leer el archivo SQL
    const sqlFilePath = join(__dirname, 'database', 'add_quote_versioning.sql');
    console.log('📄 Leyendo archivo SQL:', sqlFilePath);
    
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');
    
    console.log('🚀 Ejecutando migración de versionamiento de cotizaciones...');
    
    // Ejecutar el SQL
    await connection.query(sqlContent);
    
    console.log('✅ Migración completada exitosamente');
    
    // Verificar que las tablas y campos fueron creados
    console.log('\n📊 Verificando estructura...');
    
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME, DATA_TYPE, COLUMN_DEFAULT, IS_NULLABLE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'quotes' 
      AND COLUMN_NAME IN ('version', 'origin_quote_id')
      ORDER BY COLUMN_NAME
    `, [dbConfig.database]);
    
    console.log('\n✅ Campos en tabla quotes:');
    columns.forEach(col => {
      console.log(`  - ${col.COLUMN_NAME}: ${col.DATA_TYPE} (Default: ${col.COLUMN_DEFAULT}, Nullable: ${col.IS_NULLABLE})`);
    });
    
    const [tables] = await connection.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'quote_versions'
    `, [dbConfig.database]);
    
    if (tables.length > 0) {
      console.log('\n✅ Tabla quote_versions creada exitosamente');
      
      const [versionColumns] = await connection.query(`
        SELECT COLUMN_NAME, DATA_TYPE 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'quote_versions'
        ORDER BY ORDINAL_POSITION
      `, [dbConfig.database]);
      
      console.log('  Columnas:');
      versionColumns.forEach(col => {
        console.log(`    - ${col.COLUMN_NAME}: ${col.DATA_TYPE}`);
      });
    }
    
    console.log('\n🎉 Sistema de versionamiento instalado correctamente');
    
  } catch (error) {
    console.error('❌ Error durante la migración:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Conexión cerrada');
    }
  }
}

runMigration();

