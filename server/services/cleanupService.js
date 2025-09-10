import { query } from '../config/db.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class CleanupService {
  constructor() {
    this.logsDir = path.join(__dirname, '../../logs/sag_integration');
    this.cleanupLogsDir = path.join(__dirname, '../../logs/cleanup');
    this.retentionDays = 60; // 2 meses
    this.ensureCleanupLogsDirectory();
  }

  ensureCleanupLogsDirectory() {
    try {
      if (!fs.existsSync(this.cleanupLogsDir)) {
        fs.mkdirSync(this.cleanupLogsDir, { recursive: true });
        console.log('📁 Directorio de logs de limpieza creado:', this.cleanupLogsDir);
      }
    } catch (error) {
      console.error('Error creando directorio de logs de limpieza:', error);
    }
  }

  async logCleanupActivity(message, data = {}) {
    try {
      const timestamp = new Date().toISOString();
      const logEntry = {
        timestamp,
        message,
        data
      };

      const date = new Date().toISOString().split('T')[0];
      const logFile = path.join(this.cleanupLogsDir, `cleanup_${date}.log`);
      
      const logLine = `${timestamp} - ${message}${Object.keys(data).length > 0 ? ' - ' + JSON.stringify(data) : ''}\n`;
      
      fs.appendFileSync(logFile, logLine);
      console.log(`🧹 Cleanup Log: ${message}`, data);
    } catch (error) {
      console.error('Error escribiendo log de limpieza:', error);
    }
  }

  async getOldLogs() {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.retentionDays);
      
      const logs = await query(`
        SELECT id, json_file_path, created_at 
        FROM sag_integration_logs 
        WHERE created_at < ? 
        ORDER BY created_at ASC
      `, [cutoffDate]);

      return logs;
    } catch (error) {
      console.error('Error obteniendo logs antiguos:', error);
      throw error;
    }
  }

  async deleteLogFiles(logs) {
    let deletedFiles = 0;
    let failedDeletions = [];

    for (const log of logs) {
      if (log.json_file_path) {
        try {
          const filePath = path.join(__dirname, '../../', log.json_file_path);
          
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            deletedFiles++;
            console.log(`🗑️  Archivo eliminado: ${log.json_file_path}`);
          }
        } catch (error) {
          console.error(`Error eliminando archivo ${log.json_file_path}:`, error);
          failedDeletions.push({
            logId: log.id,
            filePath: log.json_file_path,
            error: error.message
          });
        }
      }
    }

    return { deletedFiles, failedDeletions };
  }

  async deleteOldLogsFromDatabase(logs) {
    try {
      const logIds = logs.map(log => log.id);
      
      if (logIds.length === 0) {
        return { deletedRecords: 0 };
      }

      const result = await query(`
        DELETE FROM sag_integration_logs 
        WHERE id IN (${logIds.map(() => '?').join(',')})
      `, logIds);

      return { deletedRecords: result.affectedRows };
    } catch (error) {
      console.error('Error eliminando logs de la base de datos:', error);
      throw error;
    }
  }

  async performCleanup() {
    const startTime = Date.now();
    let totalDeletedRecords = 0;
    let totalDeletedFiles = 0;
    let errors = [];

    try {
      console.log('🧹 Iniciando proceso de limpieza automática...');
      await this.logCleanupActivity('Iniciando proceso de limpieza automática', {
        retentionDays: this.retentionDays
      });

      // 1. Obtener logs antiguos
      const oldLogs = await this.getOldLogs();
      console.log(`📊 Encontrados ${oldLogs.length} logs antiguos para eliminar`);

      if (oldLogs.length === 0) {
        await this.logCleanupActivity('No hay logs antiguos para eliminar');
        return {
          success: true,
          message: 'No hay logs antiguos para eliminar',
          deletedRecords: 0,
          deletedFiles: 0,
          duration: Date.now() - startTime
        };
      }

      // 2. Eliminar archivos JSON
      console.log('🗑️  Eliminando archivos JSON...');
      const fileDeletionResult = await this.deleteLogFiles(oldLogs);
      totalDeletedFiles = fileDeletionResult.deletedFiles;
      
      if (fileDeletionResult.failedDeletions.length > 0) {
        errors.push(...fileDeletionResult.failedDeletions);
      }

      // 3. Eliminar registros de la base de datos
      console.log('🗑️  Eliminando registros de la base de datos...');
      const dbDeletionResult = await this.deleteOldLogsFromDatabase(oldLogs);
      totalDeletedRecords = dbDeletionResult.deletedRecords;

      // 4. Log del resultado
      const duration = Date.now() - startTime;
      const result = {
        success: true,
        message: 'Limpieza completada exitosamente',
        deletedRecords: totalDeletedRecords,
        deletedFiles: totalDeletedFiles,
        failedDeletions: fileDeletionResult.failedDeletions.length,
        duration
      };

      await this.logCleanupActivity('Limpieza completada', result);
      console.log('✅ Limpieza completada:', result);

      return result;

    } catch (error) {
      const duration = Date.now() - startTime;
      const errorResult = {
        success: false,
        message: 'Error durante la limpieza',
        error: error.message,
        deletedRecords: totalDeletedRecords,
        deletedFiles: totalDeletedFiles,
        duration
      };

      await this.logCleanupActivity('Error durante la limpieza', errorResult);
      console.error('❌ Error durante la limpieza:', error);
      
      return errorResult;
    }
  }

  async getCleanupStats() {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.retentionDays);

      const stats = await query(`
        SELECT 
          COUNT(*) as total_logs,
          COUNT(CASE WHEN created_at < ? THEN 1 END) as old_logs,
          COUNT(CASE WHEN created_at >= ? THEN 1 END) as recent_logs,
          MIN(created_at) as oldest_log,
          MAX(created_at) as newest_log
        FROM sag_integration_logs
      `, [cutoffDate, cutoffDate]);

      return stats[0];
    } catch (error) {
      console.error('Error obteniendo estadísticas de limpieza:', error);
      throw error;
    }
  }

  async getCleanupLogs(days = 7) {
    try {
      const logFiles = [];
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);

      if (fs.existsSync(this.cleanupLogsDir)) {
        const files = fs.readdirSync(this.cleanupLogsDir);
        
        for (const file of files) {
          if (file.startsWith('cleanup_') && file.endsWith('.log')) {
            const filePath = path.join(this.cleanupLogsDir, file);
            const stats = fs.statSync(filePath);
            
            if (stats.mtime >= cutoffDate) {
              const content = fs.readFileSync(filePath, 'utf8');
              logFiles.push({
                filename: file,
                date: file.replace('cleanup_', '').replace('.log', ''),
                size: stats.size,
                lastModified: stats.mtime,
                content: content.split('\n').filter(line => line.trim())
              });
            }
          }
        }
      }

      return logFiles.sort((a, b) => new Date(b.date) - new Date(a.date));
    } catch (error) {
      console.error('Error obteniendo logs de limpieza:', error);
      throw error;
    }
  }
}

export default new CleanupService();
