import { query } from './server/config/db.js';

async function testCities() {
  try {
    console.log('🔍 Probando consulta de ciudades...');
    
    // Probar la consulta original
    const cities1 = await query(`
      SELECT DISTINCT c.dane_code as id, c.name 
      FROM cities c
      INNER JOIN clients cl ON c.dane_code = cl.ciudad
      WHERE cl.ciudad IS NOT NULL 
        AND (cl.deleted_at IS NULL OR cl.deleted_at = '' OR cl.deleted_at = 'NULL')
        AND c.name IS NOT NULL
        AND TRIM(c.name) != ''
      ORDER BY c.name ASC
    `);
    
    console.log('🔍 Ciudades de clientes encontradas:', cities1.length);
    console.log('🔍 Primeras 5 ciudades:', cities1.slice(0, 5));
    
    // Probar la consulta alternativa
    const cities2 = await query(`
      SELECT DISTINCT c.dane_code as id, c.name 
      FROM cities c
      WHERE c.name IS NOT NULL
        AND TRIM(c.name) != ''
      ORDER BY c.name ASC
      LIMIT 10
    `);
    
    console.log('🔍 Total ciudades disponibles:', cities2.length);
    console.log('🔍 Primeras 5 ciudades disponibles:', cities2.slice(0, 5));
    
    // Verificar estructura de datos
    if (cities2.length > 0) {
      const sampleCity = cities2[0];
      console.log('🔍 Estructura de ciudad de muestra:', {
        id: sampleCity.id,
        name: sampleCity.name,
        type_id: typeof sampleCity.id,
        type_name: typeof sampleCity.name
      });
    }
    
  } catch (error) {
    console.error('❌ Error en prueba:', error);
  }
}

testCities()
  .then(() => {
    console.log('✅ Prueba completada');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Error fatal:', error);
    process.exit(1);
  });
