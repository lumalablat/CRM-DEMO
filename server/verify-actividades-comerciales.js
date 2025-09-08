import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function verifyActividadesComerciales() {
  let connection;
  
  try {
    // Conectar a la base de datos
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ssl: process.env.DB_HOST && process.env.DB_HOST.includes('rds.amazonaws.com') ? {
        rejectUnauthorized: false
      } : false
    });

    console.log('🔗 Conectado a la base de datos');

    // Verificar estructura de la tabla
    console.log('📋 Estructura de la tabla actividades_comerciales:');
    const [structure] = await connection.execute('DESCRIBE actividades_comerciales');
    console.table(structure);

    // Verificar datos
    console.log('📊 Datos en la tabla actividades_comerciales:');
    const [rows] = await connection.execute('SELECT * FROM actividades_comerciales ORDER BY id');
    console.table(rows);

    console.log(`✅ Total de registros: ${rows.length}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexión cerrada');
    }
  }
}

verifyActividadesComerciales();
