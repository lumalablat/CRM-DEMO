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
    console.log('📝 Creando tabla tipo_transaccion...');
    
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS tipo_transaccion (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL UNIQUE,
        banco INT NOT NULL,
        id_sag INT NOT NULL,
        codigo_sag VARCHAR(10) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL DEFAULT NULL,
        INDEX idx_nombre (nombre),
        INDEX idx_id_sag (id_sag),
        INDEX idx_codigo_sag (codigo_sag)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('✅ Tabla creada correctamente');

    // Insertar datos
    console.log('📊 Insertando datos...');

    const tiposTransaccion = [
      ['Datáfono Envigado', 11100510, 1, '01'],
      ['Datáfono Poblado', 11100510, 2, '02'],
      ['Link de pago', 11100505, 7, '07'],
      ['Transferencia Envigado', 11100505, 3, '03'],
      ['Transferencia Poblado', 11100510, 4, '04'],
      ['Efectivo Envigado', 11100505, 5, '05'],
      ['Efectivo Poblado', 11100510, 8, '08'],
      ['Página Web - Pasarela', 11100505, 6, '06'],
      ['ADDI', 13050510, 9, '09'],
      ['Consginación bancaria Poblado', 11100510, 11, '11'],
      ['Consginación bancaria Envigado', 11100505, 12, '12'],
      ['Link de pago lumen', 11200505, 14, '14']
    ];

    for (const [nombre, banco, idSag, codigoSag] of tiposTransaccion) {
      try {
        await connection.execute(
          'INSERT INTO tipo_transaccion (nombre, banco, id_sag, codigo_sag) VALUES (?, ?, ?, ?)',
          [nombre, banco, idSag, codigoSag]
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
    const [rows] = await connection.execute('SELECT * FROM tipo_transaccion ORDER BY id_sag');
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

