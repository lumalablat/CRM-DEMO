import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: './server/.env' });

async function createOrdersStoreTables() {
  let connection;
  
  try {
    console.log('🔗 Conectando a la base de datos...');
    
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: process.env.DB_PORT || 3306
    });

    console.log('✅ Conexión exitosa');

    // Leer el archivo SQL
    const sqlFile = fs.readFileSync(
      path.join(__dirname, 'database', 'create_orders_store_table.sql'),
      'utf8'
    );

    // Separar por declaraciones SQL
    const statements = sqlFile
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);

    console.log(`📝 Ejecutando ${statements.length} declaraciones SQL...`);

    for (const statement of statements) {
      try {
        await connection.query(statement);
        const tableName = statement.match(/CREATE TABLE.*?`?(\w+)`?/i)?.[1] || 
                         statement.match(/INSERT INTO.*?`?(\w+)`?/i)?.[1];
        if (tableName) {
          console.log(`✅ ${tableName}`);
        }
      } catch (error) {
        if (error.code === 'ER_TABLE_EXISTS_ERR') {
          console.log(`ℹ️  Tabla ya existe, continuando...`);
        } else {
          console.error(`❌ Error en declaración:`, error.message);
        }
      }
    }

    console.log('🎉 Tablas de pedidos tienda creadas exitosamente');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexión cerrada');
    }
  }
}

createOrdersStoreTables();
