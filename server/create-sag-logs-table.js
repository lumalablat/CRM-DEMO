import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

async function createSagLogsTable() {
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
    console.log('📋 Creando tabla sag_integration_logs...');
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS sag_integration_logs (
          id INT AUTO_INCREMENT PRIMARY KEY,
          timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          user_id INT NOT NULL,
          user_name VARCHAR(100) NOT NULL,
          user_email VARCHAR(150) NOT NULL,
          operation_type ENUM('crear_cliente', 'editar_cliente') NOT NULL,
          client_id INT NOT NULL,
          client_name VARCHAR(200) NOT NULL,
          sag_status ENUM('exitoso', 'fallido', 'pendiente') DEFAULT 'pendiente',
          sag_message TEXT,
          response_time_ms INT,
          json_file_path VARCHAR(500),
          user_ip VARCHAR(45),
          request_xml LONGTEXT,
          response_xml LONGTEXT,
          error_details TEXT,
          retry_count INT DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          
          INDEX idx_timestamp (timestamp),
          INDEX idx_user_id (user_id),
          INDEX idx_client_id (client_id),
          INDEX idx_sag_status (sag_status),
          INDEX idx_operation_type (operation_type)
      )
    `;
    
    await connection.execute(createTableSQL);
    console.log('✅ Tabla sag_integration_logs creada correctamente');

    // Crear directorio de logs si no existe
    const logsDir = path.join(__dirname, '../logs/sag_integration');
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
      console.log('📁 Directorio de logs creado:', logsDir);
    }

    console.log('✅ Configuración de logging SAG completada');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexión cerrada');
    }
  }
}

createSagLogsTable();
