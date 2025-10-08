import { query } from '../config/db.js';

// Configuración SAG para consultas - PRODUCCIÓN
const SAG_CONFIG = {
  url: 'http://wssagpya.azurewebsites.net/ServiceSagWeb.svc/soap',
  token: '43db56dd-dbdf-45f3-91c3-3eafc60ed2b6' // Producción: GRUPOFOKUSS-INVENTARIO-FL
};

export class SagQueryService {
  constructor() {
    this.logsDir = './logs/sag_queries';
  }

  // Método para consultar códigos de artículos disponibles
  async getArticulosCodigos(searchTerm = '') {
    try {
      console.log(`🔍 Consultando códigos de artículos con término: "${searchTerm}"`);
      
      // Consulta simplificada usando TOP en lugar de LIMIT (SQL Server)
      // Incluir artículos activos independientemente de si manejan kardex o no
      const sqlQuery = `
        SELECT TOP 50 k_sc_codigo_articulo 
        FROM articulos 
        WHERE sc_activo = 'S'
          ${searchTerm ? `AND k_sc_codigo_articulo LIKE '%${searchTerm}%'` : ''}
        ORDER BY k_sc_codigo_articulo
      `;

      const soapXml = this.buildSoapXml('consultaSagJson', sqlQuery);
      const response = await this.sendToSag(soapXml);
      
      if (response.success) {
        return this.parseJsonResponse(response.responseXml);
      } else {
        throw new Error(response.error || 'Error consultando códigos de artículos');
      }
    } catch (error) {
      console.error('Error consultando códigos de artículos:', error);
      throw error;
    }
  }

  // Método para consultar artículos por descripción
  async getArticulosPorDescripcion(searchTerm = '') {
    try {
      console.log(`🔍 Consultando artículos por descripción con término: "${searchTerm}"`);
      
      // Consulta que busca por descripción del artículo
      const sqlQuery = `
        SELECT TOP 50 k_sc_codigo_articulo, sc_detalle_articulo
        FROM articulos 
        WHERE sc_activo = 'S'
          ${searchTerm ? `AND sc_detalle_articulo LIKE '%${searchTerm}%'` : ''}
        ORDER BY sc_detalle_articulo
      `;

      const soapXml = this.buildSoapXml('consultaSagJson', sqlQuery);
      const response = await this.sendToSag(soapXml);
      
      if (response.success) {
        return this.parseJsonResponse(response.responseXml);
      } else {
        throw new Error(response.error || 'Error consultando artículos por descripción');
      }
    } catch (error) {
      console.error('Error consultando artículos por descripción:', error);
      throw error;
    }
  }

  // Método para obtener descripción de un artículo específico
  async getArticuloDescripcion(codigo) {
    try {
      console.log(`🔍 Consultando descripción para código: "${codigo}"`);
      
      const sqlQuery = `
        SELECT sc_detalle_articulo 
        FROM articulos 
        WHERE sc_activo = 'S' 
          AND k_sc_codigo_articulo = '${codigo}'
      `;

      const soapXml = this.buildSoapXml('consultaSagJson', sqlQuery);
      const response = await this.sendToSag(soapXml);
      
      if (response.success) {
        const data = this.parseJsonResponse(response.responseXml);
        return data && data.length > 0 ? data[0].sc_detalle_articulo : '';
      } else {
        throw new Error(response.error || 'Error consultando descripción del artículo');
      }
    } catch (error) {
      console.error('Error consultando descripción del artículo:', error);
      throw error;
    }
  }

  // Método para obtener componentes de un producto
  async getArticuloComponentes(codigo) {
    try {
      console.log(`🔍 Consultando componentes para código: "${codigo}"`);
      
      // Consulta completa con disponibilidad, ka_nl_articulo y grupos
      const sqlQuery = `
        SELECT 
            p.ka_nl_articulo AS ka_nl_articulo_padre,
            p.ka_ni_grupo AS ka_ni_grupo_padre,
            h.ka_nl_articulo AS ka_nl_articulo_hijo,
            h.ka_ni_grupo AS ka_ni_grupo_hijo,
            h.k_sc_codigo_articulo AS codigo_hijo,
            h.sc_detalle_articulo AS detalle_hijo,
            ac.n_cantidad,
            h.n_valor_venta_normal AS valor_venta_hijo,
            gp.sc_detalle_grupo AS detalle_grupo_padre,
            gh.sc_detalle_grupo AS detalle_grupo_hijo,
            CASE 
                WHEN DBA.f_planeador_saldo_art(h.ka_nl_articulo)
                     - DBA.f_planeador_cantidad_reservada(h.ka_nl_articulo, '')
                     + ISNULL(DBA.f_planeador_OC_OP(h.ka_nl_articulo, ''),0) < 0 
                THEN 0
                ELSE DBA.f_planeador_saldo_art(h.ka_nl_articulo)
                     - DBA.f_planeador_cantidad_reservada(h.ka_nl_articulo, '')
                     + ISNULL(DBA.f_planeador_OC_OP(h.ka_nl_articulo, ''),0)
            END AS disponibilidad
        FROM articulos p
        INNER JOIN articulos_componentes ac
            ON p.ka_nl_articulo = ac.ka_nl_articulo
        INNER JOIN articulos h
            ON ac.ka_nl_articulo_componente = h.ka_nl_articulo
        LEFT JOIN grupos gp
            ON p.ka_ni_grupo = gp.ka_ni_grupo
        LEFT JOIN grupos gh
            ON h.ka_ni_grupo = gh.ka_ni_grupo
        WHERE p.k_sc_codigo_articulo = '${codigo}'
      `;

      const soapXml = this.buildSoapXml('consultaSagJson', sqlQuery);
      const response = await this.sendToSag(soapXml);
      
      if (response.success) {
        return this.parseJsonResponse(response.responseXml);
      } else {
        throw new Error(response.error || 'Error consultando componentes del artículo');
      }
    } catch (error) {
      console.error('Error consultando componentes del artículo:', error);
      throw error;
    }
  }

  // Método para obtener espacios disponibles
  async getEspacios() {
    try {
      console.log(`🔍 Consultando espacios disponibles desde tabla spaces`);
      
      // Consultar directamente la tabla spaces de la base de datos local
      const espacios = await query(`
        SELECT id, espacio 
        FROM spaces 
        WHERE (deleted_at IS NULL OR deleted_at = '' OR deleted_at = '0000-00-00 00:00:00')
        ORDER BY id ASC
      `);
      
      console.log(`✅ Espacios encontrados:`, espacios);
      return espacios;
    } catch (error) {
      console.error('Error consultando espacios:', error);
      // Retornar espacios por defecto si falla la consulta
      return [
        { id: 1, espacio: 'SALON' },
        { id: 2, espacio: 'COCINA' },
        { id: 3, espacio: 'HABITACION' },
        { id: 4, espacio: 'BANIO' },
        { id: 5, espacio: 'PATIO' }
      ];
    }
  }

  // Método para construir XML SOAP
  buildSoapXml(method, sqlQuery) {
    const soapXml = `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" 
                  xmlns:tem="http://tempuri.org/">
  <soapenv:Header/>
  <soapenv:Body>
    <tem:${method}>
      <tem:a_s_token>${SAG_CONFIG.token}</tem:a_s_token>
      <tem:a_s_consulta>${this.escapeXml(sqlQuery)}</tem:a_s_consulta>
    </tem:${method}>
  </soapenv:Body>
</soapenv:Envelope>`;

    return soapXml;
  }

  // Método para escapar XML
  escapeXml(xml) {
    return xml
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Método para enviar petición SOAP a SAG
  async sendToSag(xml) {
    const startTime = Date.now();
    const sagUrl = SAG_CONFIG.url;
    
    try {
      console.log(`🌐 Enviando consulta a SAG: ${sagUrl}`);
      console.log(`🔑 Token SAG: ${SAG_CONFIG.token.substring(0, 10)}...`);
      console.log(`📋 Método SOAP: ${this.getMethodFromXml(xml)}`);
      
      const response = await fetch(sagUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'SOAPAction': `http://tempuri.org/IServiceSagWeb/${this.getMethodFromXml(xml)}`
        },
        body: xml,
        timeout: 30000 // 30 segundos de timeout
      });

      const responseTime = Date.now() - startTime;
      console.log(`📡 Respuesta SAG recibida en ${responseTime}ms, status: ${response.status}`);
      
      const responseXml = await response.text();
      console.log(`📄 Respuesta XML (primeros 200 caracteres): ${responseXml.substring(0, 200)}...`);

      return {
        success: response.ok,
        responseXml,
        responseTime,
        status: response.status
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      console.error(`❌ ERROR CRÍTICO consultando SAG después de ${responseTime}ms`);
      console.error(`❌ Tipo de error: ${error.name}`);
      console.error(`❌ Código de error: ${error.code || 'N/A'}`);
      console.error(`❌ Mensaje: ${error.message}`);
      console.error(`❌ Stack trace:`, error.stack);
      console.error(`❌ URL destino: ${sagUrl}`);
      console.error(`❌ Detalles completos del error:`, JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
      
      return {
        success: false,
        error: error.message,
        errorType: error.name,
        errorCode: error.code,
        responseTime,
        sagUrl: sagUrl
      };
    }
  }

  // Método para extraer el nombre del método del XML
  getMethodFromXml(xml) {
    const match = xml.match(/<tem:(\w+)>/);
    return match ? match[1] : 'consultaSagJson';
  }

  // Método para parsear respuesta JSON de SAG
  parseJsonResponse(responseXml) {
    try {
      console.log('🔍 Parseando respuesta JSON de SAG...');
      
      // Buscar el contenido JSON en la respuesta XML
      const jsonMatch = responseXml.match(/<consultaSagJsonResult>(.*?)<\/consultaSagJsonResult>/s);
      
      if (!jsonMatch) {
        console.error('❌ No se encontró resultado JSON en la respuesta');
        console.error('📄 Respuesta XML completa:', responseXml.substring(0, 1000));
        return [];
      }

      const jsonString = jsonMatch[1];
      console.log(`📄 JSON extraído: ${jsonString.substring(0, 500)}...`);
      
      // Verificar si es un array vacío
      if (jsonString.trim() === '[]') {
        console.log('📄 Respuesta: Array vacío - no hay datos');
        return [];
      }

      // Parsear el JSON
      const data = JSON.parse(jsonString);
      
      // Verificar si es un error de SAG (no de conexión, sino de base de datos)
      if (data.s_estado === 'FALLIDO') {
        console.error('❌ ERROR DE SAG - Estado: FALLIDO');
        console.error('❌ Mensaje de SAG:', data.s_mensaje);
        console.error('❌ Este es un error de la base de datos de SAG, NO de conexión');
        throw new Error(`SAG Database Error: ${data.s_mensaje}`);
      }
      
      // Verificar si el array contiene un objeto de error
      if (Array.isArray(data) && data.length > 0 && data[0].s_estado === 'FALLIDO') {
        console.error('❌ ERROR DE SAG EN ARRAY - Estado: FALLIDO');
        console.error('❌ Mensaje de SAG:', data[0].s_mensaje);
        console.error('❌ Este es un error de la base de datos de SAG, NO de conexión');
        throw new Error(`SAG Database Error: ${data[0].s_mensaje}`);
      }
      
      console.log(`✅ JSON parseado exitosamente, ${Array.isArray(data) ? data.length : 1} registros`);
      
      return Array.isArray(data) ? data : [data];
    } catch (error) {
      console.error('❌ Error parseando respuesta JSON de SAG:', error.message);
      console.error('📄 Tipo de error:', error.name);
      console.error('📄 Respuesta completa (primeros 1000 caracteres):', responseXml.substring(0, 1000));
      // RE-LANZAR el error en lugar de retornar array vacío
      // Esto permite que el controlador lo capture y envíe error HTTP 500 al frontend
      throw error;
    }
  }

  // Método para calcular precio total de un producto
  async calcularPrecioProducto(codigo) {
    try {
      console.log(`🔍 Consultando precio para código: "${codigo}"`);
      
      const sqlQuery = `
        SELECT n_valor_venta_normal 
        FROM articulos 
        WHERE sc_activo = 'S' 
          AND k_sc_codigo_articulo = '${codigo}'
      `;

      const soapXml = this.buildSoapXml('consultaSagJson', sqlQuery);
      const response = await this.sendToSag(soapXml);
      
      if (response.success) {
        const data = this.parseJsonResponse(response.responseXml);
        const precio = data && data.length > 0 ? parseFloat(data[0].n_valor_venta_normal) || 0 : 0;
        console.log(`💰 Precio obtenido para ${codigo}: $${precio}`);
        return precio;
      } else {
        throw new Error(response.error || 'Error consultando precio del artículo');
      }
    } catch (error) {
      console.error('Error calculando precio del producto:', error);
      return 0;
    }
  }
}

export default new SagQueryService();
