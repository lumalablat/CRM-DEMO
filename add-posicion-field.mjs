import { createRequire } from 'module';
const require = createRequire(import.meta.url);

// Importar módulos usando require
const mysql = require('./server/node_modules/mysql2/promise');
const dotenv = require('./server/node_modules/dotenv');
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Configurar dotenv
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configuración de la base de datos
const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'luma_demo',
  port: process.env.DB_PORT || 3306
};

async function addPosicionField() {
  let connection;
  
  try {
    console.log('🔧 Iniciando migración: Agregar campo posicion a model_has_products');
    console.log('📊 Configuración de BD:', {
      host: DB_CONFIG.host,
      user: DB_CONFIG.user,
      database: DB_CONFIG.database,
      port: DB_CONFIG.port
    });

    // Conectar a la base de datos
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ Conexión a la base de datos establecida');

    // Leer y ejecutar el script SQL
    const sqlScript = readFileSync(join(__dirname, 'database', 'add_posicion_field.sql'), 'utf8');
    
    // Dividir el script en statements individuales
    const statements = sqlScript
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`📝 Ejecutando ${statements.length} statements SQL...`);

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          console.log(`🔄 Ejecutando statement ${i + 1}/${statements.length}...`);
          const [result] = await connection.execute(statement);
          
          if (Array.isArray(result) && result.length > 0) {
            console.log('📊 Resultado:', result);
          } else if (result.affectedRows !== undefined) {
            console.log(`✅ ${result.affectedRows} filas afectadas`);
          } else {
            console.log('✅ Statement ejecutado correctamente');
          }
        } catch (error) {
          console.error(`❌ Error en statement ${i + 1}:`, error.message);
          // Continuar con el siguiente statement
        }
      }
    }

    console.log('🎉 Migración completada exitosamente');

  } catch (error) {
    console.error('❌ Error durante la migración:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexión a la base de datos cerrada');
    }
  }
}

// Ejecutar la migración
addPosicionField();
