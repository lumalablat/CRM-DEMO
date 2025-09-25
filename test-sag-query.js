import SagQueryService from './server/services/sagQueryService.js';

async function testSagQueries() {
  console.log('🧪 Iniciando pruebas de consultas SAG...\n');

  try {
    // Test 1: Consultar espacios
    console.log('1️⃣ Probando consulta de espacios...');
    const espacios = await SagQueryService.getEspacios();
    console.log('✅ Espacios obtenidos:', espacios);
    console.log('📊 Total de espacios:', espacios.length);
    console.log('');

    // Test 2: Consultar códigos de artículos
    console.log('2️⃣ Probando consulta de códigos de artículos...');
    const codigos = await SagQueryService.getArticulosCodigos('COL0012');
    console.log('✅ Códigos obtenidos:', codigos);
    console.log('📊 Total de códigos encontrados:', codigos.length);
    console.log('');

    // Test 3: Consultar descripción específica
    console.log('3️⃣ Probando consulta de descripción para COL0012...');
    const descripcion = await SagQueryService.getArticuloDescripcion('COL0012');
    console.log('✅ Descripción obtenida:', descripcion);
    console.log('');

  } catch (error) {
    console.error('❌ Error en las pruebas:', error.message);
    console.error('🔍 Stack trace:', error.stack);
  }
}

testSagQueries();

