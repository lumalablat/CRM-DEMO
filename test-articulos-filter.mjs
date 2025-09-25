import SagQueryService from './server/services/sagQueryService.js';

async function testArticulosFilter() {
  console.log('🧪 Probando filtros de artículos...\n');

  try {
    // Test 1: Ver artículos sin filtros
    console.log('1️⃣ Probando consulta de artículos sin filtros...');
    const testQuery = `
      SELECT TOP 5 k_sc_codigo_articulo, sc_detalle_articulo, sc_maneja_kardex, sc_activo
      FROM articulos 
    `;

    const soapXml = SagQueryService.buildSoapXml('consultaSagJson', testQuery);
    const response = await SagQueryService.sendToSag(soapXml);
    
    if (response.success) {
      const articulos = SagQueryService.parseJsonResponse(response.responseXml);
      console.log('✅ Artículos encontrados:', articulos);
    }

    console.log('\n2️⃣ Probando consulta de artículos con filtros...');
    const filterQuery = `
      SELECT TOP 5 k_sc_codigo_articulo, sc_detalle_articulo, sc_maneja_kardex, sc_activo
      FROM articulos 
      WHERE sc_maneja_kardex = 'S' AND sc_activo = 'S'
    `;

    const soapXml2 = SagQueryService.buildSoapXml('consultaSagJson', filterQuery);
    const response2 = await SagQueryService.sendToSag(soapXml2);
    
    if (response2.success) {
      const articulosFiltrados = SagQueryService.parseJsonResponse(response2.responseXml);
      console.log('✅ Artículos filtrados:', articulosFiltrados);
    }

  } catch (error) {
    console.error('❌ Error en las pruebas:', error.message);
  }
}

testArticulosFilter();

