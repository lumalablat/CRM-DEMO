import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

async function createOrdersStoreTables() {
  let connection;
  
  try {
    console.log('🔌 Conectando a la base de datos...');
    
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: process.env.DB_PORT || 3306
    });
    
    console.log('✅ Conectado exitosamente');
    
    // Leer el archivo SQL
    const sqlFile = path.join(__dirname, '..', 'database', 'create_orders_store_table.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');
    
    // Dividir por punto y coma y ejecutar cada statement
    const statements = sql.split(';').filter(stmt => stmt.trim());
    
    for (const statement of statements) {
      if (statement.trim()) {
        console.log('📝 Ejecutando statement...');
        await connection.query(statement);
        console.log('✅ Statement ejecutado');
      }
    }
    
    console.log('✅ Tablas de pedidos de tienda creadas exitosamente');
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexión cerrada');
    }
  }
}

createOrdersStoreTables();
