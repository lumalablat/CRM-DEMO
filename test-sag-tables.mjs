import SagQueryService from './server/services/sagQueryService.js';

async function testSagTables() {
  console.log('🧪 Probando tablas disponibles en SAG...\n');

  try {
    // Test 1: Ver todas las tablas
    console.log('1️⃣ Probando consulta de todas las tablas...');
    const testQuery = `
      SELECT TOP 10 TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_TYPE = 'BASE TABLE'
      ORDER BY TABLE_NAME
    `;

    const soapXml = SagQueryService.buildSoapXml('consultaSagJson', testQuery);
    const response = await SagQueryService.sendToSag(soapXml);
    
    if (response.success) {
      const tables = SagQueryService.parseJsonResponse(response.responseXml);
      console.log('✅ Tablas encontradas:', tables);
    } else {
      console.error('❌ Error:', response.error);
    }

    console.log('\n2️⃣ Probando consulta de artículos...');
    const articulosQuery = `
      SELECT TOP 5 k_sc_codigo_articulo, sc_detalle_articulo
      FROM articulos 
      WHERE sc_activo = 'S'
    `;

    const soapXml2 = SagQueryService.buildSoapXml('consultaSagJson', articulosQuery);
    const response2 = await SagQueryService.sendToSag(soapXml2);
    
    if (response2.success) {
      const articulos = SagQueryService.parseJsonResponse(response2.responseXml);
      console.log('✅ Artículos encontrados:', articulos);
    } else {
      console.error('❌ Error:', response2.error);
    }

  } catch (error) {
    console.error('❌ Error en las pruebas:', error.message);
  }
}

testSagTables();

