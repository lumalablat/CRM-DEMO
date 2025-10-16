import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: './server/.env' });

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  ssl: {
    rejectUnauthorized: false
  }
});

async function checkOrdersTable() {
  try {
    console.log('🔍 Verificando estructura de la tabla orders...\n');
    
    const [columns] = await pool.query('DESCRIBE orders');
    
    console.log('📋 Columnas de la tabla orders:');
    console.log('─'.repeat(80));
    columns.forEach(col => {
      console.log(`${col.Field.padEnd(30)} | ${col.Type.padEnd(20)} | ${col.Null.padEnd(5)} | ${col.Key.padEnd(5)} | ${col.Default || 'NULL'}`);
    });
    console.log('─'.repeat(80));
    
    // Verificar campos específicos
    const requiredFields = [
      'consecutivo',
      'fecha_vencimiento', 
      'ciudad', 
      'sended_to_sag', 
      'fecha_entrega', 
      'pedido',
      'version'
    ];
    
    console.log('\n✅ Verificación de campos requeridos:');
    requiredFields.forEach(field => {
      const exists = columns.find(col => col.Field === field);
      if (exists) {
        console.log(`✅ ${field.padEnd(30)} - Tipo: ${exists.Type}`);
      } else {
        console.log(`❌ ${field.padEnd(30)} - NO EXISTE`);
      }
    });
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkOrdersTable();




