import SagQueryService from './server/services/sagQueryService.js';

async function testFijCode() {
  console.log('🧪 Probando con código FIJ0001...\n');

  try {
    console.log('1️⃣ Probando búsqueda de códigos con "FIJ"...');
    const codigos = await SagQueryService.getArticulosCodigos('FIJ');
    console.log('✅ Códigos encontrados:', codigos);
    console.log('');

    console.log('2️⃣ Probando descripción para código "FIJ0001"...');
    const descripcion = await SagQueryService.getArticuloDescripcion('FIJ0001');
    console.log('✅ Descripción:', descripcion);
    console.log('');

    console.log('3️⃣ Probando componentes para código "FIJ0001"...');
    const componentes = await SagQueryService.getArticuloComponentes('FIJ0001');
    console.log('✅ Componentes:', componentes);
    console.log('');

    console.log('4️⃣ Probando precio para código "FIJ0001"...');
    const precio = await SagQueryService.calcularPrecioProducto('FIJ0001');
    console.log('✅ Precio calculado:', precio);

  } catch (error) {
    console.error('❌ Error en las pruebas:', error.message);
  }
}

testFijCode();

