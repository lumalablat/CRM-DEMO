import SagIntegrationService from '../services/sagIntegrationService.js';
import { query } from '../config/db.js';

// Integrar nuevo cliente con SAG
export async function integrateNewClient(req, res) {
  try {
    const { clientId } = req.params;
    const user = req.user; // Del middleware de autenticación
    const userIp = req.ip || req.connection.remoteAddress;

    if (!clientId) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID de cliente requerido' 
      });
    }

    // Verificar que el cliente existe
    const [clients] = await query('SELECT id FROM clients WHERE id = ?', [clientId]);
    if (clients.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Cliente no encontrado' 
      });
    }

    // Ejecutar integración
    const result = await SagIntegrationService.integrateNewClient(clientId, user, userIp);

    res.json({
      success: result.success,
      status: result.status,
      message: result.message,
      logId: result.logId,
      responseTime: result.responseTime
    });

  } catch (error) {
    console.error('Error en integración SAG:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
}

// Obtener logs de integración (solo admins)
export async function getLogs(req, res) {
  try {
    const { page = 1, limit = 10, status, userId, clientId, startDate, endDate, operation } = req.query;
    const offset = (page - 1) * limit;

    let whereConditions = [];
    let queryParams = [];

    // Filtros
    if (status) {
      whereConditions.push('sag_status = ?');
      queryParams.push(status);
    }

    if (userId) {
      whereConditions.push('user_id = ?');
      queryParams.push(userId);
    }

    if (clientId) {
      whereConditions.push('client_id = ?');
      queryParams.push(clientId);
    }

    if (startDate) {
      whereConditions.push('timestamp >= ?');
      queryParams.push(startDate);
    }

    if (endDate) {
      whereConditions.push('timestamp <= ?');
      queryParams.push(endDate);
    }

    if (operation) {
      whereConditions.push('operation_type = ?');
      queryParams.push(operation);
    }

    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';

    // Consulta principal - usar interpolación para LIMIT y OFFSET
    const logsQuery = `
      SELECT 
        id, timestamp, user_name, user_email, operation_type, 
        client_id, client_name, sag_status, sag_message, 
        response_time_ms, retry_count, created_at, updated_at,
        request_xml, response_xml, error_details, user_ip, json_file_path
      FROM sag_integration_logs${whereClause ? ' ' + whereClause : ''}
      ORDER BY timestamp DESC 
      LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
    `;
    
    const logs = await query(logsQuery, queryParams);

    // Contar total para paginación
    const countQuery = `SELECT COUNT(*) as total FROM sag_integration_logs${whereClause ? ' ' + whereClause : ''}`;
    const countParams = whereConditions.length > 0 ? queryParams : [];
    const [countResult] = await query(countQuery, countParams);
    const total = countResult.total;

    res.json({
      success: true,
      data: logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error obteniendo logs:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo logs',
      error: error.message
    });
  }
}

// Obtener detalle de un log específico (solo admins)
export async function getLogDetail(req, res) {
  try {
    const { logId } = req.params;

    const logQuery = `
      SELECT * FROM sag_integration_logs WHERE id = ?
    `;

    const [logs] = await query(logQuery, [logId]);

    if (logs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Log no encontrado'
      });
    }

    res.json({
      success: true,
      data: logs[0]
    });

  } catch (error) {
    console.error('Error obteniendo detalle del log:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo detalle del log',
      error: error.message
    });
  }
}

// Reintentar integración fallida (solo admins)
export async function retryIntegration(req, res) {
  try {
    const { logId } = req.params;
    const user = req.user;
    const userIp = req.ip || req.connection.remoteAddress;

    // Obtener el log original
    const logs = await query('SELECT * FROM sag_integration_logs WHERE id = ?', [logId]);
    
    if (logs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Log no encontrado'
      });
    }

    const originalLog = logs[0];

    // Validar que el log tenga los datos necesarios
    if (!originalLog.client_id) {
      console.error('Error: Log sin client_id:', originalLog);
      return res.status(400).json({
        success: false,
        message: 'El log no tiene un client_id válido'
      });
    }

    console.log('Reintentando integración para client_id:', originalLog.client_id);

    // Incrementar contador de reintentos
    await query('UPDATE sag_integration_logs SET retry_count = retry_count + 1 WHERE id = ?', [logId]);

    // Ejecutar nueva integración
    const result = await SagIntegrationService.integrateNewClient(
      originalLog.client_id, 
      user, 
      userIp
    );

    res.json({
      success: result.success,
      status: result.status,
      message: result.message,
      newLogId: result.logId,
      originalLogId: logId
    });

  } catch (error) {
    console.error('Error reintentando integración:', error);
    res.status(500).json({
      success: false,
      message: 'Error reintentando integración',
      error: error.message
    });
  }
}

// Obtener estadísticas de integración (solo admins)
export async function getStats(req, res) {
  try {
    const { days = 30 } = req.query;

    // Estadísticas generales
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN sag_status = 'exitoso' THEN 1 ELSE 0 END) as exitosos,
        SUM(CASE WHEN sag_status = 'fallido' THEN 1 ELSE 0 END) as fallidos,
        AVG(response_time_ms) as tiempo_promedio
      FROM sag_integration_logs 
      WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)
    `;

    const [stats] = await query(statsQuery, [days]);

    // Estadísticas por día
    const dailyStatsQuery = `
      SELECT 
        DATE(timestamp) as fecha,
        COUNT(*) as total,
        SUM(CASE WHEN sag_status = 'exitoso' THEN 1 ELSE 0 END) as exitosos,
        SUM(CASE WHEN sag_status = 'fallido' THEN 1 ELSE 0 END) as fallidos
      FROM sag_integration_logs 
      WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY DATE(timestamp)
      ORDER BY fecha DESC
    `;

    const dailyStats = await query(dailyStatsQuery, [days]);

    // Clientes más problemáticos
    const problematicClientsQuery = `
      SELECT 
        client_id, 
        client_name,
        COUNT(*) as total_intentos,
        SUM(CASE WHEN sag_status = 'fallido' THEN 1 ELSE 0 END) as fallos
      FROM sag_integration_logs 
      WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY client_id, client_name
      HAVING fallos > 0
      ORDER BY fallos DESC, total_intentos DESC
      LIMIT 10
    `;

    const problematicClients = await query(problematicClientsQuery, [days]);

    res.json({
      success: true,
      data: {
        general: stats,
        daily: dailyStats,
        problematicClients
      }
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo estadísticas',
      error: error.message
    });
  }
}

// Verificar estado del servidor SAG
export async function checkSagServerStatus(req, res) {
  try {
    const status = await SagIntegrationService.checkSagServerStatus();
    
    res.json({
      success: true,
      sagServer: status
    });
  } catch (error) {
    console.error('Error verificando estado SAG:', error);
    res.status(500).json({
      success: false,
      message: 'Error verificando estado del servidor SAG',
      error: error.message
    });
  }
}
