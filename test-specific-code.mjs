import SagQueryService from './server/services/sagQueryService.js';

async function testSpecificCode() {
  console.log('🧪 Probando búsqueda de códigos específicos...\n');

  try {
    // Probar con códigos que sabemos que existen
    console.log('1️⃣ Probando búsqueda de códigos con "ANT"...');
    const codigos = await SagQueryService.getArticulosCodigos('ANT');
    console.log('✅ Códigos encontrados:', codigos);
    console.log('');

    console.log('2️⃣ Probando descripción para código "ANT"...');
    const descripcion = await SagQueryService.getArticuloDescripcion('ANT');
    console.log('✅ Descripción:', descripcion);
    console.log('');

    console.log('3️⃣ Probando componentes para código "ANT"...');
    const componentes = await SagQueryService.getArticuloComponentes('ANT');
    console.log('✅ Componentes:', componentes);
    console.log('');

    console.log('4️⃣ Probando precio para código "ANT"...');
    const precio = await SagQueryService.calcularPrecioProducto('ANT');
    console.log('✅ Precio calculado:', precio);

  } catch (error) {
    console.error('❌ Error en las pruebas:', error.message);
  }
}

testSpecificCode();

