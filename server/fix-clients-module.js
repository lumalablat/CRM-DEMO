import { query } from './config/db.js';
import dotenv from 'dotenv';

dotenv.config();

async function fixClientsModule() {
  try {
    console.log('🔧 Iniciando correcciones del módulo de clientes...');
    
    // 1. Verificar si la tabla documents_types existe y crear si no existe
    console.log('\n📋 1. Verificando tabla documents_types...');
    
    const tableExists = await query(`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = DATABASE() 
      AND table_name = 'documents_types'
    `);
    
    if (tableExists[0].count === 0) {
      console.log('📝 Creando tabla documents_types...');
      await query(`
        CREATE TABLE documents_types (
          id INT PRIMARY KEY AUTO_INCREMENT,
          nombre VARCHAR(100) NOT NULL,
          tipo VARCHAR(10) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);
      
      // Insertar datos básicos
      await query(`
        INSERT INTO documents_types (nombre, tipo) VALUES 
        ('Cédula de Ciudadanía', 'CC'),
        ('Cédula de Extranjería', 'CE'),
        ('NIT', 'NIT'),
        ('Pasaporte', 'PASSPORT')
      `);
      console.log('✅ Tabla documents_types creada con datos básicos');
    } else {
      console.log('✅ Tabla documents_types ya existe');
      
      // Verificar si tiene AUTO_INCREMENT
      const tableInfo = await query(`
        SELECT AUTO_INCREMENT 
        FROM information_schema.tables 
        WHERE table_schema = DATABASE() 
        AND table_name = 'documents_types'
      `);
      
      if (!tableInfo[0].AUTO_INCREMENT) {
        console.log('🔧 Agregando AUTO_INCREMENT a documents_types...');
        await query(`
          ALTER TABLE documents_types 
          MODIFY COLUMN id INT AUTO_INCREMENT PRIMARY KEY
        `);
        console.log('✅ AUTO_INCREMENT agregado');
      } else {
        console.log('✅ documents_types ya tiene AUTO_INCREMENT');
      }
    }
    
    // 2. Verificar estructura de la tabla clients
    console.log('\n📋 2. Verificando estructura de tabla clients...');
    
    const clientsColumns = await query(`
      SELECT COLUMN_NAME, DATA_TYPE, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
      FROM information_schema.columns 
      WHERE table_schema = DATABASE() 
      AND table_name = 'clients'
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('📊 Columnas actuales de clients:');
    clientsColumns.forEach(col => {
      console.log(`  - ${col.COLUMN_NAME}: ${col.COLUMN_TYPE} (${col.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL'})`);
    });
    
    // 3. Verificar datos de prueba
    console.log('\n📋 3. Verificando datos de prueba...');
    
    const sampleClients = await query(`
      SELECT id, nombre, documento, naturaleza, tipo_documento, tipo_tercero, tipo_cliente, cupo_maximo
      FROM clients 
      LIMIT 3
    `);
    
    console.log('📊 Clientes de muestra:');
    sampleClients.forEach(client => {
      console.log(`  - ID: ${client.id}, Nombre: ${client.nombre}, Naturaleza: ${client.naturaleza}, Tipo Doc: ${client.tipo_documento}, Tipo Tercero: ${client.tipo_tercero}, Tipo Cliente: ${client.tipo_cliente}, Cupo: ${client.cupo_maximo}`);
    });
    
    // 4. Verificar documents_types
    console.log('\n📋 4. Verificando documents_types...');
    
    const docTypes = await query(`
      SELECT id, nombre, tipo 
      FROM documents_types 
      ORDER BY id
    `);
    
    console.log('📊 Tipos de documentos:');
    docTypes.forEach(doc => {
      console.log(`  - ID: ${doc.id}, Nombre: ${doc.nombre}, Tipo: ${doc.tipo}`);
    });
    
    console.log('\n✅ Verificación completada. El módulo está listo para las correcciones.');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

fixClientsModule();

