import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function createFormasPagos() {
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

    // Crear tabla
    console.log('📋 Creando tabla formas_pagos...');
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS formas_pagos (
          id INT AUTO_INCREMENT PRIMARY KEY,
          forma_pago VARCHAR(50) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `;
    
    await connection.execute(createTableSQL);
    console.log('✅ Tabla creada correctamente');

    // Insertar datos
    console.log('📋 Insertando datos...');
    const insertSQL = `
      INSERT INTO formas_pagos (forma_pago) VALUES 
      ('CONTADO'),
      ('30 DÍAS'),
      ('45 DÍAS'),
      ('60 DÍAS'),
      ('90 DÍAS'),
      ('15 DÍAS'),
      ('CREDITO')
    `;
    
    await connection.execute(insertSQL);
    console.log('✅ Datos insertados correctamente');

    // Verificar que se creó la tabla y los datos
    console.log('🔍 Verificando tabla creada...');
    const [rows] = await connection.execute('SELECT * FROM formas_pagos ORDER BY id');
    
    console.log('✅ Tabla formas_pagos creada exitosamente');
    console.log('📊 Datos insertados:');
    rows.forEach(row => {
      console.log(`  ${row.id}: ${row.forma_pago}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexión cerrada');
    }
  }
}

createFormasPagos();
