import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Cargar variables de entorno
dotenv.config();

async function addEnviadoSagField() {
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
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'clients' AND COLUMN_NAME = 'enviado_sag'
    `, [process.env.DB_NAME || 'luma_demo']);

    if (columns.length > 0) {
      console.log('✅ El campo enviado_sag ya existe en la tabla clients');
      return;
    }

    // Agregar el campo enviado_sag
    await connection.execute(`
      ALTER TABLE clients 
      ADD COLUMN enviado_sag TINYINT(1) DEFAULT 0 COMMENT 'Indica si el cliente fue enviado exitosamente a SAG (1=Enviado, 0=No enviado)'
    `);

    console.log('✅ Campo enviado_sag agregado exitosamente');

    // Crear índice para mejorar el rendimiento
    try {
      await connection.execute(`
        CREATE INDEX idx_clients_enviado_sag ON clients(enviado_sag)
      `);
      console.log('✅ Índice idx_clients_enviado_sag creado exitosamente');
    } catch (indexError) {
      if (indexError.code === 'ER_DUP_KEYNAME') {
        console.log('ℹ️  El índice idx_clients_enviado_sag ya existe');
      } else {
        console.log('⚠️  Error al crear índice:', indexError.message);
      }
    }

    // Verificar la estructura de la tabla
    const [tableStructure] = await connection.execute(`
      DESCRIBE clients
    `);

    console.log('\n📋 Estructura actualizada de la tabla clients:');
    tableStructure.forEach(row => {
      if (row.Field === 'enviado_sag') {
        console.log(`  ✅ ${row.Field}: ${row.Type} (${row.Default}) - ${row.Comment || 'Sin comentario'}`);
      }
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('ℹ️  El campo enviado_sag ya existe en la tabla');
    }
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexión cerrada');
    }
  }
}

// Ejecutar la función
addEnviadoSagField();










