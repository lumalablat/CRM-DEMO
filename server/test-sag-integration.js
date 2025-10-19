import sagIntegrationService from './services/sagIntegrationService.js';
import dotenv from 'dotenv';

dotenv.config();

async function testSagIntegration() {
  console.log('🧪 Iniciando prueba de integración SAG...');
  
  // Datos de prueba de usuario
  const testUser = {
    id: 1,
    full_name: 'Usuario de Prueba',
    email: 'test@luma_demo.com'
  };
  
  // ID de cliente de prueba (debe existir en la base de datos)
  const testClientId = 1; // Cambiar por un ID válido
  
  try {
    console.log(`📋 Probando integración para cliente ID: ${testClientId}`);
    
    const result = await sagIntegrationService.integrateNewClient(
      testClientId, 
      testUser, 
      '127.0.0.1'
    );
    
    console.log('✅ Resultado de la integración:');
    console.log(JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('🎉 ¡Integración SAG exitosa!');
    } else {
      console.log('⚠️ Integración SAG falló, pero el sistema funcionó correctamente');
    }
    
  } catch (error) {
    console.error('❌ Error en la prueba:', error.message);
  }
}

// Verificar conexión básica con SAG
async function testSagConnection() {
  console.log('🔗 Probando conexión básica con SAG...');
  
  try {
    const testXml = `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
               xmlns:xsd="http://www.w3.org/2001/XMLSchema" 
               xmlns:soap="http://schemas.xmlsoap.org/soap/">
  <soap:Body>
    <CrearCliente xmlns="http://tempuri.org/">
      <servidor>data14.sagerp.co</servidor>
      <puerto>54106</puerto>
      <baseDatos>GRUPOFOKUSS-INVENTARIO-FL</baseDatos>
      <usuario>GRUPOFOKUSS-API-SAG</usuario>
      <contrasena>Upm-274-Ytz-2378</contrasena>
      <codigoCliente>TEST123</codigoCliente>
      <nombreCliente>Cliente de Prueba</nombreCliente>
      <actividadComercial>Comercial</actividadComercial>
      <codigoDaneCiudad>05001</codigoDaneCiudad>
      <direccion>Calle Test 123</direccion>
      <telefono>3001234567</telefono>
      <email>test@test.com</email>
      <formaPago>CONTADO</formaPago>
      <retenedor>N</retenedor>
      <iva>19</iva>
      <rut></rut>
      <activoFijo>N</activoFijo>
      <zona>MEDELLIN Y AREA METROPOLITANA</zona>
      <activoComercial>S</activoComercial>
      <activo>S</activo>
      <tipoCliente>E-COMMERCE</tipoCliente>
      <comisionVentas>0</comisionVentas>
      <comisionCobros>0</comisionCobros>
      <descuento>0</descuento>
      <descuentoPp>0</descuentoPp>
      <precioVenta>1</precioVenta>
    </CrearCliente>
  </soap:Body>
</soap:Envelope>`;

    const response = await fetch('http://data14.sagerp.co:54106/WebServiceSAG.asmx', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': 'http://tempuri.org/CrearCliente'
      },
      body: testXml
    });

    console.log(`📡 Status de respuesta: ${response.status}`);
    
    if (response.ok) {
      const responseText = await response.text();
      console.log('📄 Respuesta SAG:');
      console.log(responseText.substring(0, 500) + '...');
      console.log('✅ Conexión con SAG exitosa');
    } else {
      console.log('❌ Error en la conexión con SAG');
    }
    
  } catch (error) {
    console.error('❌ Error de conexión:', error.message);
  }
}

// Ejecutar pruebas
async function runTests() {
  console.log('🚀 Iniciando pruebas de integración SAG\n');
  
  await testSagConnection();
  console.log('\n' + '='.repeat(50) + '\n');
  await testSagIntegration();
  
  console.log('\n✨ Pruebas completadas');
}

runTests();
