import mysql from './server/node_modules/mysql2/promise.js';
import dotenv from './server/node_modules/dotenv/lib/main.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, 'server', '.env') });

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'crm_sistema',
  port: process.env.DB_PORT || 3306,
  multipleStatements: true
};

async function runMigration() {
  let connection;
  
  try {
    console.log('🔧 Conectando a la base de datos...');
    console.log('📍 Host:', dbConfig.host);
    console.log('📍 Database:', dbConfig.database);
    
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ Conexión establecida exitosamente');
    
    // Leer el archivo SQL
    const sqlFilePath = join(__dirname, 'database', 'migrate_products_quotes_to_model_has_products.sql');
    console.log('📄 Leyendo archivo SQL:', sqlFilePath);
    
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');
    
    console.log('🚀 Ejecutando migración de products_quotes a model_has_products...');
    console.log('⚠️  NOTA: Esta migración NO eliminará products_quotes');
    console.log('⚠️  La tabla products_quotes se eliminará manualmente después de validación');
    
    // Ejecutar el SQL
    await connection.query(sqlContent);
    
    console.log('\n✅ Migración completada exitosamente');
    
    // Verificar resultados
    console.log('\n📊 Verificando resultados de la migración...');
    
    const [prodQuotesCount] = await connection.query(`
      SELECT COUNT(*) as total FROM products_quotes
    `);
    
    const [modelHasProductsCount] = await connection.query(`
      SELECT COUNT(*) as total 
      FROM model_has_products 
      WHERE model_type = 'quotes'
    `);
    
    console.log('\n📈 Resumen:');
    console.log(`  - products_quotes: ${prodQuotesCount[0].total} registros`);
    console.log(`  - model_has_products (quotes): ${modelHasProductsCount[0].total} registros`);
    
    if (modelHasProductsCount[0].total > 0) {
      console.log('\n✅ Datos migrados exitosamente');
      
      // Mostrar ejemplo de registros migrados
      const [sample] = await connection.query(`
        SELECT 
          model_id,
          product_id,
          componente,
          codigo_producto,
          descripcion_producto,
          cantidad,
          precio,
          descuento,
          valor_descuento
        FROM model_has_products 
        WHERE model_type = 'quotes'
        LIMIT 3
      `);
      
      console.log('\n📋 Ejemplos de registros migrados:');
      sample.forEach((row, idx) => {
        console.log(`\n  ${idx + 1}. Cotización #${row.model_id}`);
        console.log(`     - Código: ${row.codigo_producto}`);
        console.log(`     - Descripción: ${row.descripcion_producto}`);
        console.log(`     - Cantidad: ${row.cantidad}`);
        console.log(`     - Precio: $${row.precio}`);
        console.log(`     - Descuento: ${row.descuento}%`);
        console.log(`     - Valor Descuento: $${row.valor_descuento}`);
        console.log(`     - Es hijo: ${row.componente ? 'Sí (componente de ' + row.componente + ')' : 'No (producto padre)'}`);
      });
    } else {
      console.log('\n⚠️  No se encontraron datos en products_quotes para migrar');
    }
    
    console.log('\n🎉 Proceso de migración completado');
    console.log('\n📝 SIGUIENTE PASO:');
    console.log('   1. Probar crear una nueva cotización');
    console.log('   2. Probar editar una cotización existente');
    console.log('   3. Verificar que los productos se muestren correctamente');
    console.log('   4. Una vez validado TODO, eliminar manualmente la tabla products_quotes');
    
  } catch (error) {
    console.error('❌ Error durante la migración:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Conexión cerrada');
    }
  }
}

runMigration();


