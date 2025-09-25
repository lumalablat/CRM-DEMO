const mysql = require('mysql2/promise');
require('dotenv').config();

async function testUpdateQuote() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });
    
    console.log('🔍 Buscando cotización para probar actualización...');
    
    // Buscar una cotización existente
    const [quotes] = await connection.execute('SELECT id, forma_pago, estado FROM quotes ORDER BY id DESC LIMIT 1');
    
    if (quotes.length === 0) {
      console.log('❌ No hay cotizaciones para probar');
      await connection.end();
      return;
    }
    
    const quoteId = quotes[0].id;
    console.log('📋 Cotización encontrada:', quotes[0]);
    
    // Simular datos que enviaría el frontend
    const mockRequestBody = {
      client_id: 1,
      fecha_vencimiento: '2025-01-15',
      unidad_negocio: 'Fokuss',
      centro_costo: 1,
      forma_pago: 2, // 30 DÍAS
      tiempo_entrega: 15,
      direccion_entrega: 'Calle 123 #45-67',
      ciudad_entrega: 'Bogotá',
      tipo_inmueble: 1,
      descuento: 0,
      nota_despacho: 'Prueba de actualización',
      converted_to_order: 0,
      products: [],
      financialData: {
        flete: 50000,
        descuentoValue: 0,
        iva: 9500,
        total: 594500
      }
    };
    
    console.log('\\n🧪 Simulando actualización con datos mock:');
    console.log('forma_pago:', mockRequestBody.forma_pago, 'tipo:', typeof mockRequestBody.forma_pago);
    
    // Procesar forma_pago como lo hace el controlador
    const forma_pago = mockRequestBody.forma_pago;
    const formaPagoId = parseInt(forma_pago) || 1;
    console.log('formaPagoId procesado:', formaPagoId, 'tipo:', typeof formaPagoId);
    
    // Ejecutar la actualización
    const updateQuery = `
      UPDATE quotes SET
        client_id = ?,
        fecha_vencimiento = ?,
        unidad_negocio = ?,
        centro_costo = ?,
        forma_pago = ?,
        tiempo_entrega = ?,
        direccion_entrega = ?,
        ciudad = ?,
        tipo_inmueble_id = ?,
        descuento = ?,
        descuento_value = ?,
        nota_despacho = ?,
        subtotal = ?,
        flete = ?,
        subtotal_con_descuento = ?,
        iva = ?,
        total = ?,
        estado = ?,
        converted_to_order = ?,
        updated_by = ?,
        updated_at = NOW()
      WHERE id = ?
    `;
    
    const updateParams = [
      mockRequestBody.client_id,
      mockRequestBody.fecha_vencimiento,
      mockRequestBody.unidad_negocio,
      mockRequestBody.centro_costo,
      formaPagoId,
      mockRequestBody.tiempo_entrega,
      mockRequestBody.direccion_entrega,
      mockRequestBody.ciudad_entrega,
      mockRequestBody.tipo_inmueble,
      mockRequestBody.descuento,
      mockRequestBody.financialData.descuentoValue,
      mockRequestBody.nota_despacho,
      500000, // subtotal
      mockRequestBody.financialData.flete,
      500000, // subtotal_con_descuento
      mockRequestBody.financialData.iva,
      mockRequestBody.financialData.total,
      6, // estado (Nueva)
      mockRequestBody.converted_to_order,
      1, // updated_by (mock user ID)
      quoteId
    ];
    
    console.log('\\n🔍 Ejecutando UPDATE...');
    console.log('Query:', updateQuery);
    console.log('Parámetros:', updateParams);
    
    const [result] = await connection.execute(updateQuery, updateParams);
    
    console.log('\\n✅ Resultado:');
    console.log('affectedRows:', result.affectedRows);
    console.log('changedRows:', result.changedRows);
    
    // Verificar que se actualizó
    const [updatedQuote] = await connection.execute('SELECT id, forma_pago FROM quotes WHERE id = ?', [quoteId]);
    console.log('\\n📋 Cotización después de la actualización:');
    console.table(updatedQuote);
    
    // Verificar qué forma de pago corresponde
    if (updatedQuote[0].forma_pago) {
      const [formaPago] = await connection.execute('SELECT * FROM formas_pagos WHERE id = ?', [updatedQuote[0].forma_pago]);
      console.log('\\n🎯 Forma de pago actual:');
      console.table(formaPago);
    }
    
    await connection.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  }
}

testUpdateQuote();


