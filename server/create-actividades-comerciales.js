import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

async function createActividadesComerciales() {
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
    console.log('📋 Creando tabla actividades_comerciales...');
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS actividades_comerciales (
          id INT AUTO_INCREMENT PRIMARY KEY,
          actividad VARCHAR(100) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `;
    
    await connection.execute(createTableSQL);
    console.log('✅ Tabla creada correctamente');

    // Insertar datos
    console.log('📋 Insertando datos...');
    const insertSQL = `
      INSERT INTO actividades_comerciales (actividad) VALUES 
      ('Persona Natural'),
      ('Arquitectura y Diseño'),
      ('Comercial'),
      ('Hotelero'),
      ('Inmobiliario'),
      ('Constructora'),
      ('Administrativo'),
      ('Financiero'),
      ('Gerencia'),
      ('Logística'),
      ('Mercadeo'),
      ('Otros'),
      ('Producción'),
      ('Proyectos')
    `;
    
    await connection.execute(insertSQL);
    console.log('✅ Datos insertados correctamente');

    // Verificar que se creó la tabla y los datos
    console.log('🔍 Verificando tabla creada...');
    const [rows] = await connection.execute('SELECT * FROM actividades_comerciales ORDER BY id');
    
    console.log('✅ Tabla actividades_comerciales creada exitosamente');
    console.log('📊 Datos insertados:');
    rows.forEach(row => {
      console.log(`  ${row.id}: ${row.actividad}`);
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

createActividadesComerciales();
