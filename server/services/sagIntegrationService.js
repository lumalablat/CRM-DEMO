import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuración SAG - PRODUCCIÓN
const SAG_CONFIG = {
  url: 'http://wssagpya.azurewebsites.net/ServiceSagWeb.svc/soap',
  token: '43db56dd-dbdf-45f3-91c3-3eafc60ed2b6' // Producción: GRUPOFOKUSS-INVENTARIO-FL
};

export class SagIntegrationService {
  constructor() {
    this.logsDir = path.join(__dirname, '../../logs/sag_integration');
    this.ensureLogsDirectory();
  }

  async checkSagServerStatus() {
    const sagUrl = SAG_CONFIG.url;
    
    try {
      console.log(`🔍 Verificando estado del servidor SAG: ${sagUrl}`);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 segundos timeout
      
      const response = await fetch(sagUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'User-Agent': 'CRM-Sistema-HealthCheck'
        }
      });
      
      clearTimeout(timeoutId);
      
      return {
        available: true,
        status: response.status,
        message: 'Servidor SAG disponible'
      };
    } catch (error) {
      let message = 'Servidor SAG no disponible';
      
      if (error.name === 'AbortError') {
        message = 'Timeout - Servidor SAG no responde';
      } else if (error.code === 'ENOTFOUND') {
        message = 'Servidor SAG no encontrado (DNS)';
      } else if (error.code === 'ECONNREFUSED') {
        message = 'Conexión rechazada - Servidor SAG puede estar caído';
      } else if (error.code === 'ETIMEDOUT') {
        message = 'Timeout de conexión - Servidor SAG no responde';
      }
      
      return {
        available: false,
        error: error.message,
        code: error.code,
        message: message
      };
    }
  }

  ensureLogsDirectory() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    
    const dateDir = path.join(this.logsDir, String(year), month, day);
    
    if (!fs.existsSync(dateDir)) {
      fs.mkdirSync(dateDir, { recursive: true });
    }
    
    return dateDir;
  }

  async getClientDataWithRelations(clientId) {
    try {
      const clientQuery = `
        SELECT 
          c.*,
          ac.tipo as actividad_comercial_nombre,
          fp.forma_pago as forma_pago_nombre,
          ci.name as ciudad_nombre
        FROM clients c
        LEFT JOIN act_comerciales_clientes ac ON c.actividad_comercial = ac.id
        LEFT JOIN formas_pagos fp ON c.forma_pago = fp.id
        LEFT JOIN cities ci ON c.ciudad = ci.dane_code
        WHERE c.id = ?
      `;
      
      console.log(`🔍 Obteniendo datos actualizados del cliente ID: ${clientId}`);
      const rows = await query(clientQuery, [clientId]);
      const clientData = rows[0] || null;
      
      if (clientData) {
        console.log(`📊 Datos obtenidos del cliente ${clientId}:`);
        console.log(`   - tipo_documento: "${clientData.tipo_documento}"`);
        console.log(`   - documento: "${clientData.documento}"`);
        console.log(`   - digito_verificacion: "${clientData.digito_verificacion}"`);
        console.log(`   - nombre: "${clientData.nombre}"`);
        console.log(`   - naturaleza: "${clientData.naturaleza}"`);
        console.log(`   - updated_at: "${clientData.updated_at}"`);
      } else {
        console.log(`❌ No se encontraron datos para el cliente ${clientId}`);
      }
      
      return clientData;
    } catch (error) {
      console.error('Error obteniendo datos del cliente:', error);
      throw error;
    }
  }

  buildSagXml(clientData) {
    // Mapear datos del cliente a la estructura requerida por SAG
    const naturaleza = clientData.naturaleza === 'N' ? 'N' : 'J'; // N=Natural, J=Jurídica
    const tipoDocumento = this.mapTipoDocumento(clientData.tipo_documento);
    const tipoTercero = clientData.es_retenedor_fuente ? 'C' : 'S'; // C=Contribuyente, S=Sin responsabilidad
    
    console.log(`🔧 Mapeando datos para XML SAG:`);
    console.log(`   - tipo_documento original: "${clientData.tipo_documento}"`);
    console.log(`   - tipo_documento (JSON): ${JSON.stringify(clientData.tipo_documento)}`);
    console.log(`   - tipo_documento mapeado: "${tipoDocumento}"`);
    console.log(`   - naturaleza: "${clientData.naturaleza}" -> "${naturaleza}"`);
    console.log(`   - documento: "${clientData.documento}"`);
    console.log(`   - digito_verificacion: "${clientData.digito_verificacion}"`);
    
    // Campos opcionales para factura electrónica
    const generafacelectronica = clientData.email_factura_electronica ? 'S' : 'N';
    const emailFacElectronica = clientData.email_factura_electronica || '';
    
    // Función helper para incluir solo campos con valores
    const includeField = (fieldName, value) => {
      if (value !== null && value !== undefined && value !== '') {
        return `${fieldName}="${value}"`;
      }
      return '';
    };
    
    // Construir atributos del cliente según el ejemplo proporcionado
    const clienteAttributes = [
      includeField('actividadComercial', clientData.actividad_comercial_nombre || 'OTROS'),
      includeField('codigoDaneCiudad', clientData.ciudad_nombre || 'MEDELLIN'),
      includeField('naturaleza', naturaleza),
      includeField('tipoDocumento', tipoDocumento),
      includeField('documento', clientData.documento),
      includeField('digitoVerificacion', clientData.digito_verificacion),
      includeField('nombre', clientData.full_name || clientData.nombre || ''),
      includeField('direccion', clientData.direccion),
      includeField('tipoTercero', tipoTercero),
      includeField('telefonoPpal', clientData.telefono_principal),
      includeField('email', clientData.email),
      includeField('activoFijo', 'N'),
      includeField('formaPago', clientData.forma_pago_nombre || 'CONTADO'),
      includeField('zona', 'MEDELLIN Y AREA METROPOLITANA'),
      includeField('retenedor', clientData.es_retenedor_fuente ? 'S' : 'N'),
      includeField('iva', clientData.iva ? 'S' : 'N'),
      includeField('activoComercial', 'S'),
      includeField('activo', 'S'),
      includeField('rut', clientData.rut || ''),
      includeField('tipoCliente', clientData.tipo_cliente || ''),
      includeField('comisionVentas', '0'),
      includeField('comisionCobros', '0'),
      includeField('descuento', '0'),
      includeField('descuentoPp', '0'),
      includeField('precioVenta', '1'),
      includeField('cupoMaximo', '999999999'),
      includeField('apellido1', clientData.primer_apellido || ''),
      includeField('apellido2', clientData.segundo_apellido || ''),
      includeField('nombre1', clientData.primer_nombre || ''),
      includeField('nombre2', clientData.segundo_nombre || '')
    ].filter(attr => attr !== ''); // Filtrar atributos vacíos
    
    // Construir XML de cliente según el manual
    const clientXml = `<clientes>
  <cliente ${clienteAttributes.join('\n    ')}/>
</clientes>`;

    console.log(`📄 XML del cliente construido:`);
    console.log(clientXml);

    // Construir SOAP envelope con el método correcto
    const soapXml = `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" 
                  xmlns:tem="http://tempuri.org/">
  <soapenv:Header/>
  <soapenv:Body>
    <tem:insercionSag>
      <tem:a_s_token>${SAG_CONFIG.token}</tem:a_s_token>
      <tem:a_s_tipo>1</tem:a_s_tipo>
      <tem:a_s_xml>${this.escapeXml(clientXml)}</tem:a_s_xml>
    </tem:insercionSag>
  </soapenv:Body>
</soapenv:Envelope>`;

    return soapXml;
  }

  mapTipoDocumento(tipoDocumento) {
    const mapping = {
      'CC': 'C',  // Cédula de Ciudadanía
      'CE': 'E',  // Cédula de Extranjería
      'NIT': 'A', // NIT
      'TI': 'T',  // Tarjeta de Identidad
      'RC': 'R',  // Registro Civil
      'PA': 'P',  // Pasaporte
      'N': 'N'    // NIT (alternativo)
    };
    
    const mappedValue = mapping[tipoDocumento] || 'C';
    console.log(`🗺️  Mapeando tipo documento: "${tipoDocumento}" -> "${mappedValue}"`);
    console.log(`🔍 Tipo de dato recibido: ${typeof tipoDocumento}, longitud: ${tipoDocumento ? tipoDocumento.length : 'null'}`);
    console.log(`🔍 Mapeo disponible:`, Object.keys(mapping));
    
    return mappedValue;
  }

  escapeXml(xml) {
    return xml
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async sendToSag(xml) {
    const startTime = Date.now();
    const sagUrl = SAG_CONFIG.url;
    
    try {
      console.log(`🌐 Intentando conectar a SAG: ${sagUrl}`);
      console.log(`📝 XML a enviar (primeros 200 caracteres): ${xml.substring(0, 200)}...`);
      
      const response = await fetch(sagUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'SOAPAction': 'http://tempuri.org/IServiceSagWeb/insercionSag'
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
      console.error(`❌ Error conectando a SAG después de ${responseTime}ms:`, error.message);
      console.error(`🔍 Tipo de error:`, error.name);
      console.error(`🔍 Código de error:`, error.code);
      
      return {
        success: false,
        error: error.message,
        errorType: error.name,
        errorCode: error.code,
        responseTime
      };
    }
  }

  parseSagResponse(responseXml) {
    try {
      console.log('🔍 Parseando respuesta SAG...');
      
      // Buscar el estado en la respuesta XML
      const estadoMatch = responseXml.match(/<a:s_estado>(.*?)<\/a:s_estado>/s);
      const mensajeMatch = responseXml.match(/<a:s_mensaje>(.*?)<\/a:s_mensaje>/s);
      const identificadorMatch = responseXml.match(/<a:s_identificador>(.*?)<\/a:s_identificador>/s);
      const documentoMatch = responseXml.match(/<a:s_num_documento>(.*?)<\/a:s_num_documento>/s);
      
      const estado = estadoMatch ? estadoMatch[1] : 'DESCONOCIDO';
      const mensaje = mensajeMatch ? mensajeMatch[1] : 'Sin mensaje';
      const identificador = identificadorMatch ? identificadorMatch[1] : '';
      const documento = documentoMatch ? documentoMatch[1] : '';
      
      console.log(`📊 Estado: ${estado}, Mensaje: ${mensaje}`);
      
      // Determinar si fue exitoso o fallido según el manual
      if (estado === 'EXITOSO') {
        return { 
          status: 'exitoso', 
          message: mensaje,
          identificador: identificador,
          documento: documento
        };
      } else if (estado === 'FALLIDO') {
        return { 
          status: 'fallido', 
          message: mensaje,
          identificador: identificador,
          documento: documento
        };
      } else {
        return { 
          status: 'fallido', 
          message: `Estado desconocido: ${estado} - ${mensaje}`,
          identificador: identificador,
          documento: documento
        };
      }
    } catch (error) {
      console.error('❌ Error parseando respuesta SAG:', error);
      return { 
        status: 'fallido', 
        message: 'Error parseando respuesta SAG: ' + error.message 
      };
    }
  }

  async saveLogToDatabase(logData) {
    try {
      const insertQuery = `
        INSERT INTO sag_integration_logs (
          user_id, user_name, user_email, operation_type, client_id, client_name,
          sag_status, sag_message, response_time_ms, json_file_path, user_ip,
          request_xml, response_xml, error_details
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const values = [
        logData.userId,
        logData.userName,
        logData.userEmail,
        logData.operationType,
        logData.clientId,
        logData.clientName,
        logData.sagStatus,
        logData.sagMessage,
        logData.responseTime,
        logData.jsonFilePath,
        logData.userIp,
        logData.requestXml,
        logData.responseXml,
        logData.errorDetails
      ];

      const result = await query(insertQuery, values);
      return result.insertId;
    } catch (error) {
      console.error('Error guardando log en base de datos:', error);
      throw error;
    }
  }

  async saveLogToJson(logData) {
    try {
      const dateDir = this.ensureLogsDirectory();
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `cliente_${logData.clientId}_${timestamp}.json`;
      const filePath = path.join(dateDir, filename);

      await fs.promises.writeFile(filePath, JSON.stringify(logData, null, 2));
      
      return filePath;
    } catch (error) {
      console.error('Error guardando log JSON:', error);
      throw error;
    }
  }

  async integrateNewClient(clientId, user, userIp = null) {
    const startTime = Date.now();
    let logData = {
      userId: user.id,
      userName: user.full_name || user.name,
      userEmail: user.email,
      operationType: 'crear_cliente',
      clientId: clientId,
      clientName: '',
      sagStatus: 'pendiente',
      sagMessage: '',
      responseTime: 0,
      jsonFilePath: '',
      userIp: userIp,
      requestXml: '',
      responseXml: '',
      errorDetails: '',
      timestamp: new Date().toISOString()
    };

    try {
      // 1. Obtener datos del cliente con relaciones
      console.log(`🔄 Iniciando integración SAG para cliente ${clientId}`);
      const clientData = await this.getClientDataWithRelations(clientId);
      
      if (!clientData) {
        throw new Error('Cliente no encontrado');
      }

      logData.clientName = clientData.full_name || clientData.nombre || 'Sin nombre';

      // 2. Construir XML para SAG
      const requestXml = this.buildSagXml(clientData);
      logData.requestXml = requestXml;

      // 3. Enviar a SAG
      console.log('📤 Enviando datos a SAG...');
      const sagResponse = await this.sendToSag(requestXml);
      
      logData.responseTime = sagResponse.responseTime;
      logData.responseXml = sagResponse.responseXml || '';

      // 4. Procesar respuesta
      if (sagResponse.success) {
        const parsedResponse = this.parseSagResponse(sagResponse.responseXml);
        logData.sagStatus = parsedResponse.status;
        logData.sagMessage = parsedResponse.message;
        
        console.log(`✅ Respuesta SAG: ${parsedResponse.status} - ${parsedResponse.message}`);
      } else {
        logData.sagStatus = 'fallido';
        
        // Determinar el tipo de error y mensaje apropiado
        if (sagResponse.errorType === 'TypeError' && sagResponse.errorCode === 'ENOTFOUND') {
          logData.sagMessage = 'Servidor SAG no encontrado - Verificar conectividad';
          logData.errorDetails = `DNS Error: ${sagResponse.error}`;
        } else if (sagResponse.errorType === 'TypeError' && sagResponse.errorCode === 'ECONNREFUSED') {
          logData.sagMessage = 'Conexión rechazada por SAG - Servidor puede estar caído';
          logData.errorDetails = `Connection Refused: ${sagResponse.error}`;
        } else if (sagResponse.errorType === 'TypeError' && sagResponse.errorCode === 'ETIMEDOUT') {
          logData.sagMessage = 'Timeout de conexión con SAG - Servidor no responde';
          logData.errorDetails = `Timeout: ${sagResponse.error}`;
        } else {
          logData.sagMessage = 'Error de conexión con SAG';
          logData.errorDetails = `${sagResponse.errorType || 'Unknown'}: ${sagResponse.error}`;
        }
        
        console.log(`❌ Error SAG: ${logData.sagMessage}`);
        console.log(`🔍 Detalles: ${logData.errorDetails}`);
      }

      // 5. Guardar logs
      logData.jsonFilePath = await this.saveLogToJson({
        ...logData,
        clientData,
        sagResponse
      });

      const logId = await this.saveLogToDatabase(logData);
      
      console.log(`📋 Log guardado con ID: ${logId}`);

      return {
        success: logData.sagStatus === 'exitoso',
        status: logData.sagStatus,
        message: logData.sagMessage,
        logId: logId,
        responseTime: logData.responseTime
      };

    } catch (error) {
      console.error('❌ Error en integración SAG:', error);
      
      logData.sagStatus = 'fallido';
      logData.sagMessage = 'Error interno del sistema';
      logData.errorDetails = error.message;
      logData.responseTime = Date.now() - startTime;

      try {
        logData.jsonFilePath = await this.saveLogToJson(logData);
        await this.saveLogToDatabase(logData);
      } catch (logError) {
        console.error('Error guardando logs de error:', logError);
      }

      return {
        success: false,
        status: 'fallido',
        message: 'Error interno del sistema',
        error: error.message
      };
    }
  }

  // Función específica para enviar clientes existentes a SAG
  async sendClientToSAG(clientId, user, userIp = null) {
    const startTime = Date.now();
    let logData = {
      userId: user.id,
      userName: user.full_name || user.name,
      userEmail: user.email,
      operationType: 'enviar_cliente_existente',
      clientId: clientId,
      clientName: '',
      sagStatus: 'pendiente',
      sagMessage: '',
      responseTime: 0,
      jsonFilePath: '',
      userIp: userIp,
      requestXml: '',
      responseXml: '',
      errorDetails: '',
      timestamp: new Date().toISOString()
    };

    try {
      // 1. Obtener datos del cliente con relaciones
      console.log(`🔄 Enviando cliente existente ${clientId} a SAG`);
      const clientData = await this.getClientDataWithRelations(clientId);
      
      if (!clientData) {
        throw new Error('Cliente no encontrado');
      }

      logData.clientName = clientData.full_name || clientData.nombre || 'Sin nombre';

      // 2. Construir XML para SAG
      const requestXml = this.buildSagXml(clientData);
      logData.requestXml = requestXml;

      // 3. Enviar a SAG
      console.log('📤 Enviando datos a SAG...');
      const sagResponse = await this.sendToSag(requestXml);
      
      logData.responseTime = sagResponse.responseTime;
      logData.responseXml = sagResponse.responseXml || '';

      // 4. Procesar respuesta
      if (sagResponse.success) {
        const parsedResponse = this.parseSagResponse(sagResponse.responseXml);
        logData.sagStatus = parsedResponse.status;
        logData.sagMessage = parsedResponse.message;
        
        console.log(`✅ Respuesta SAG: ${parsedResponse.status} - ${parsedResponse.message}`);
      } else {
        logData.sagStatus = 'fallido';
        
        // Determinar el tipo de error y mensaje apropiado
        if (sagResponse.errorType === 'TypeError' && sagResponse.errorCode === 'ENOTFOUND') {
          logData.sagMessage = 'Servidor SAG no encontrado - Verificar conectividad';
          logData.errorDetails = `DNS Error: ${sagResponse.error}`;
        } else if (sagResponse.errorType === 'TypeError' && sagResponse.errorCode === 'ECONNREFUSED') {
          logData.sagMessage = 'Conexión rechazada por SAG - Servidor puede estar caído';
          logData.errorDetails = `Connection Refused: ${sagResponse.error}`;
        } else if (sagResponse.errorType === 'TypeError' && sagResponse.errorCode === 'ETIMEDOUT') {
          logData.sagMessage = 'Timeout de conexión con SAG - Servidor no responde';
          logData.errorDetails = `Timeout: ${sagResponse.error}`;
        } else {
          logData.sagMessage = 'Error de conexión con SAG';
          logData.errorDetails = `${sagResponse.errorType || 'Unknown'}: ${sagResponse.error}`;
        }
        
        console.log(`❌ Error SAG: ${logData.sagMessage}`);
        console.log(`🔍 Detalles: ${logData.errorDetails}`);
      }

      // 5. Guardar logs
      logData.jsonFilePath = await this.saveLogToJson({
        ...logData,
        clientData,
        sagResponse
      });

      const logId = await this.saveLogToDatabase(logData);
      
      console.log(`📋 Log guardado con ID: ${logId}`);

      return {
        success: logData.sagStatus === 'exitoso',
        status: logData.sagStatus,
        message: logData.sagMessage,
        logId: logId,
        responseTime: logData.responseTime
      };

    } catch (error) {
      console.error('❌ Error en sendClientToSAG:', error);
      
      logData.sagStatus = 'fallido';
      logData.sagMessage = 'Error interno del sistema';
      logData.errorDetails = error.message;
      logData.responseTime = Date.now() - startTime;

      try {
        logData.jsonFilePath = await this.saveLogToJson(logData);
        await this.saveLogToDatabase(logData);
      } catch (logError) {
        console.error('Error guardando logs de error:', logError);
      }

      return {
        success: false,
        status: 'fallido',
        message: 'Error interno del sistema',
        error: error.message
      };
    }
  }
}

export default new SagIntegrationService();
