import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Cargar variables de entorno
dotenv.config({ path: join(__dirname, '../.env') });

const runMigration = async () => {
  let connection;
  
  try {
    console.log('🔗 Conectando a la base de datos...');
    
    // Crear conexión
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

    // Crear tabla
    console.log('📝 Creando tabla entidad_origen...');
    
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS entidad_origen (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL DEFAULT NULL,
        INDEX idx_nombre (nombre)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('✅ Tabla creada correctamente');

    // Insertar datos
    console.log('📊 Insertando datos...');

    const entidades = [
      'Bancolombia',
      'BBVA',
      'Banco de Bogotá',
      'DaviPlata',
      'Davivienda',
      'Banco Finandina',
      'Banco de Occidente',
      'Banco Falabella',
      'Banco Av Villas',
      'Nequi',
      'Banco Caja Social',
      'Banco Colpatria',
      'Scotiabank Colpatria',
      'Banco Popular'
    ];

    for (const nombre of entidades) {
      try {
        await connection.execute(
          'INSERT INTO entidad_origen (nombre) VALUES (?)',
          [nombre]
        );
        console.log(`  ✅ Insertado: ${nombre}`);
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          console.log(`  ⚠️  Ya existe: ${nombre}`);
        } else {
          throw error;
        }
      }
    }

    console.log('✅ Migración completada exitosamente');

    // Verificar datos insertados
    const [rows] = await connection.execute('SELECT * FROM entidad_origen ORDER BY nombre');
    console.log('\n📋 Registros en la tabla:');
    console.table(rows);

  } catch (error) {
    console.error('❌ Error en la migración:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Conexión cerrada');
    }
  }
};

runMigration();

