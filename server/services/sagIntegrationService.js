import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuración SAG
const SAG_CONFIG = {
  server: 'data14.sagerp.co',
  port: 54106,
  database: 'GRUPOFOKUSS-INVENTARIO-FL',
  username: 'GRUPOFOKUSS-API-SAG',
  password: 'Upm-274-Ytz-2378'
};

export class SagIntegrationService {
  constructor() {
    this.logsDir = path.join(__dirname, '../../logs/sag_integration');
    this.ensureLogsDirectory();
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
          ac.actividad as actividad_comercial_nombre,
          fp.forma_pago as forma_pago_nombre,
          ci.name as ciudad_nombre
        FROM clients c
        LEFT JOIN actividades_comerciales ac ON c.actividad_comercial = ac.id
        LEFT JOIN formas_pagos fp ON c.forma_pago = fp.id
        LEFT JOIN cities ci ON c.ciudad = ci.dane_code
        WHERE c.id = ?
      `;
      
      const [rows] = await query(clientQuery, [clientId]);
      return rows[0] || null;
    } catch (error) {
      console.error('Error obteniendo datos del cliente:', error);
      throw error;
    }
  }

  buildSagXml(clientData) {
    // Lógica condicional para RUT
    const rut = clientData.naturaleza === 'S' ? clientData.documento : '';
    
    const xml = `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
               xmlns:xsd="http://www.w3.org/2001/XMLSchema" 
               xmlns:soap="http://schemas.xmlsoap.org/soap/">
  <soap:Body>
    <CrearCliente xmlns="http://tempuri.org/">
      <servidor>${SAG_CONFIG.server}</servidor>
      <puerto>${SAG_CONFIG.port}</puerto>
      <baseDatos>${SAG_CONFIG.database}</baseDatos>
      <usuario>${SAG_CONFIG.username}</usuario>
      <contrasena>${SAG_CONFIG.password}</contrasena>
      <codigoCliente>${clientData.documento}</codigoCliente>
      <nombreCliente>${clientData.full_name || clientData.nombre}</nombreCliente>
      <actividadComercial>${clientData.actividad_comercial_nombre || ''}</actividadComercial>
      <codigoDaneCiudad>${clientData.ciudad_nombre || ''}</codigoDaneCiudad>
      <direccion>${clientData.direccion || ''}</direccion>
      <telefono>${clientData.telefono || ''}</telefono>
      <email>${clientData.email || ''}</email>
      <formaPago>${clientData.forma_pago_nombre || ''}</formaPago>
      <retenedor>${clientData.es_retenedor_fuente ? 'S' : 'N'}</retenedor>
      <iva>${clientData.iva || '0'}</iva>
      <rut>${rut}</rut>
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

    return xml;
  }

  async sendToSag(xml) {
    const startTime = Date.now();
    
    try {
      const response = await fetch('http://data14.sagerp.co:54106/WebServiceSAG.asmx', {
        method: 'POST',
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'SOAPAction': 'http://tempuri.org/CrearCliente'
        },
        body: xml
      });

      const responseTime = Date.now() - startTime;
      const responseXml = await response.text();

      return {
        success: response.ok,
        responseXml,
        responseTime,
        status: response.status
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      return {
        success: false,
        error: error.message,
        responseTime
      };
    }
  }

  parseSagResponse(responseXml) {
    try {
      // Extraer el resultado del XML SOAP
      const resultMatch = responseXml.match(/<CrearClienteResult>(.*?)<\/CrearClienteResult>/s);
      if (!resultMatch) {
        return { status: 'fallido', message: 'Respuesta XML inválida' };
      }

      const result = resultMatch[1];
      
      // Determinar si fue exitoso o fallido
      if (result.includes('EXITOSO') || result.includes('CREADO')) {
        return { status: 'exitoso', message: result };
      } else if (result.includes('FALLIDO') || result.includes('ERROR')) {
        return { status: 'fallido', message: result };
      } else {
        return { status: 'fallido', message: result };
      }
    } catch (error) {
      return { status: 'fallido', message: 'Error parseando respuesta SAG: ' + error.message };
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
        logData.sagMessage = 'Error de conexión con SAG';
        logData.errorDetails = sagResponse.error || 'Error desconocido';
        
        console.log(`❌ Error SAG: ${logData.errorDetails}`);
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
}

export default new SagIntegrationService();
