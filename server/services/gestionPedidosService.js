import sql from 'mssql';

// Configuración de conexión SQL Server
const sqlServerConfig = {
  server: 'data14.sagerp.co',
  port: 54106,
  database: 'GRUPOFOKUSS-INVENTARIO-FL',
  user: 'GRUPOFOKUSS-API-SAG',
  password: 'Upm-274-Ytz-2378',
  options: {
    encrypt: true,
    trustServerCertificate: true,
    enableArithAbort: true,
    connectionTimeout: 30000,
    requestTimeout: 30000
  }
};

/**
 * Ejecuta el SP DBA.sp_planeador_gestion_demanda_v2
 * @param {Object} params - Parámetros del SP
 * @returns {Promise<Array>} - Resultado del SP
 */
export const consultarGestionDemanda = async (params) => {
  console.log('🔍 [GESTION][SERVICE] consultarGestionDemanda - Parámetros recibidos:', params);
  
  let pool;
  try {
    // Crear conexión
    console.log('📡 [GESTION][SERVICE] Conectando a SQL Server...');
    pool = await sql.connect(sqlServerConfig);
    console.log('✅ [GESTION][SERVICE] Conexión establecida');

    // Preparar request
    const request = pool.request();
    
    // Agregar parámetros (nombres exactos del SP)
    request.input('escalaTiempo', sql.NVarChar(50), params.tiempoRotacion || '');
    request.input('categoria', sql.NVarChar(50), params.categoria || 'TODOS');
    request.input('linea', sql.NVarChar(50), params.linea || 'TODOS');
    request.input('top', sql.Int, params.top || 10);
    request.input('periocidad', sql.Int, params.tiempoSugerido || 3);
    request.input('codigoArticulo', sql.NVarChar(50), params.articuloSeleccionado || '');
    request.input('alertas', sql.Int, params.alertas || 0);

    console.log('🔍 [GESTION][SERVICE] Parámetros para SP:', {
      tiempoRotacion: params.tiempoRotacion,
      categoria: params.categoria,
      linea: params.linea,
      top: params.top,
      tiempoSugerido: params.tiempoSugerido,
      articuloSeleccionado: params.articuloSeleccionado,
      alertas: params.alertas
    });

    // Ejecutar SP
    console.log('⚙️ [GESTION][SERVICE] Ejecutando SP: DBA.sp_planeador_gestion_demanda_v2');
    const result = await request.execute('DBA.sp_planeador_gestion_demanda_v2');
    
    console.log('✅ [GESTION][SERVICE] SP ejecutado exitosamente');
    console.log('📊 [GESTION][SERVICE] Registros retornados:', result.recordset ? result.recordset.length : 0);
    
    if (result.recordset && result.recordset.length > 0) {
      console.log('📄 [GESTION][SERVICE] Primer registro (original):', result.recordset[0]);
    }

    // Mapear los nombres de columnas del SP a camelCase para el frontend
    const dataMapped = (result.recordset || []).map(row => ({
      codigoComponente: row['CODIGO COMPONENTE'],
      nombreComponente: row['NOMBRE COMPONENTE'],
      categoria: row['CATEGORIA'],
      linea: row['LINEA'],
      existenciaTotalInventario: row['EXISTENCIA TOTAL INVENTARIO'],
      unidadesReservadas: row['UNIDADES RESERVADAS'],
      unidadesDisponibles: row['UNIDADES DISPONIBLES'],
      ocOpEnCamino: row['OC/OP EN CAMINO PARA STOCK'],
      subtotalInventario: row['SUBTOTAL INVENTARIO'],
      rotacionPromedioUltimoMes: row['ROTACIÓN PROMEDIO ULTIMO MES'],
      rotacionPromedioUltimos3Meses: row['ROTACIÓN PROMEDIO ULTIMOS 3 MESES'],
      rotacionPromedioUltimos6Meses: row['ROTACIÓN PROMEDIO ULTIMOS 6 MESES'],
      rotacionPromedioUltimoAnio: row['ROTACIÓN PROMEDIO ULTIMO AÑO'],
      tiempoMinimoInventario: row['TIEMPO MÍNIMO DE INVENTARIO'],
      cantidadSugeridaCompra: row['CANTIDAD SUGERIDA DE COMPRA'],
      empresa: row['EMPRESA'],
      costo: row['COSTO'],
      bodega: row['BODEGA'],
      unidadesAComprar: 0 // Campo editable por el usuario
    }));
    
    console.log('🔄 [GESTION][SERVICE] Datos mapeados a camelCase');
    if (dataMapped.length > 0) {
      console.log('📄 [GESTION][SERVICE] Primer registro (mapeado):', dataMapped[0]);
    }
    
    return dataMapped;

  } catch (error) {
    console.error('❌ [GESTION][SERVICE] Error ejecutando SP:', error.message);
    console.error('❌ [GESTION][SERVICE] Stack:', error.stack);
    throw new Error(`Error ejecutando SP de gestión de demanda: ${error.message}`);
  } finally {
    // Cerrar conexión
    if (pool) {
      try {
        await pool.close();
        console.log('🔌 [GESTION][SERVICE] Conexión cerrada');
      } catch (err) {
        console.error('⚠️ [GESTION][SERVICE] Error cerrando conexión:', err.message);
      }
    }
  }
};

/**
 * Consulta artículos (para autocompletado)
 * @param {string} query - Texto de búsqueda
 * @returns {Promise<Array>} - Lista de artículos
 */
export const consultarArticulos = async (query) => {
  console.log('🔍 [GESTION][SERVICE] consultarArticulos - Query:', query);
  
  let pool;
  try {
    pool = await sql.connect(sqlServerConfig);
    const request = pool.request();
    
    request.input('query', sql.NVarChar(100), query || '');
    
    console.log('⚙️ [GESTION][SERVICE] Ejecutando SP: DBA.sp_planeador_consultar_articulos');
    const result = await request.execute('DBA.sp_planeador_consultar_articulos');
    
    console.log('✅ [GESTION][SERVICE] Artículos encontrados:', result.recordset ? result.recordset.length : 0);
    
    return result.recordset || [];

  } catch (error) {
    console.error('❌ [GESTION][SERVICE] Error consultando artículos:', error.message);
    throw new Error(`Error consultando artículos: ${error.message}`);
  } finally {
    if (pool) {
      await pool.close();
    }
  }
};

/**
 * Genera documentos (OC/OP) mediante XML
 * @param {Array} documentos - Array de documentos a generar
 * @returns {Promise<Object>} - Resultado de la generación
 */
export const generarDocumentos = async (documentos) => {
  console.log('🔍 [GESTION][SERVICE] generarDocumentos - Documentos recibidos:', documentos.length);
  
  let pool;
  try {
    pool = await sql.connect(sqlServerConfig);
    const request = pool.request();
    
    // Construir XML con los documentos
    const xmlDocumentos = construirXMLDocumentos(documentos);
    console.log('📄 [GESTION][SERVICE] XML generado (primeros 500 chars):', xmlDocumentos.substring(0, 500));
    
    request.input('xmlDocumentos', sql.NVarChar(sql.MAX), xmlDocumentos);
    
    console.log('⚙️ [GESTION][SERVICE] Ejecutando SP: DBA.sp_web_grabar_documento');
    const result = await request.execute('DBA.sp_web_grabar_documento');
    
    console.log('✅ [GESTION][SERVICE] Documentos generados exitosamente');
    
    // El SP puede no retornar result set, se considera éxito si no hay error
    return {
      success: true,
      message: 'Documentos generados correctamente',
      data: result.recordset || []
    };

  } catch (error) {
    console.error('❌ [GESTION][SERVICE] Error generando documentos:', error.message);
    throw new Error(`Error generando documentos: ${error.message}`);
  } finally {
    if (pool) {
      await pool.close();
    }
  }
};

/**
 * Construye XML para el SP de generación de documentos
 * @param {Array} documentos - Array de documentos
 * @returns {string} - XML string
 */
function construirXMLDocumentos(documentos) {
  let xml = '<documentos>';
  
  documentos.forEach(doc => {
    xml += '<documento>';
    xml += `<codigo>${doc.codigo || ''}</codigo>`;
    xml += `<cantidad>${doc.cantidad || 0}</cantidad>`;
    xml += `<empresa>${doc.empresa || ''}</empresa>`;
    xml += `<tipo>${doc.tipo || ''}</tipo>`; // OC o OP
    xml += '</documento>';
  });
  
  xml += '</documentos>';
  
  return xml;
}

export default {
  consultarGestionDemanda,
  consultarArticulos,
  generarDocumentos
};

