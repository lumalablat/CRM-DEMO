import SagQueryService from './server/services/sagQueryService.js';

async function testArticuloFields() {
  console.log('🧪 Probando campos de artículo FIJ0001...\n');

  try {
    console.log('1️⃣ Probando todos los campos disponibles...');
    const testQuery = `
      SELECT TOP 1 *
      FROM articulos 
      WHERE k_sc_codigo_articulo = 'FIJ0001'
    `;

    const soapXml = SagQueryService.buildSoapXml('consultaSagJson', testQuery);
    const response = await SagQueryService.sendToSag(soapXml);
    
    if (response.success) {
      const articulo = SagQueryService.parseJsonResponse(response.responseXml);
      console.log('✅ Artículo completo:', JSON.stringify(articulo, null, 2));
    }

  } catch (error) {
    console.error('❌ Error en las pruebas:', error.message);
  }
}

testArticuloFields();

