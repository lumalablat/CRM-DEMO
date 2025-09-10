import CleanupService from '../services/cleanupService.js';

// Ejecutar limpieza manual (solo admins)
export async function performCleanup(req, res) {
  try {
    console.log('🧹 Ejecutando limpieza manual...');
    
    const result = await CleanupService.performCleanup();
    
    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        data: {
          deletedRecords: result.deletedRecords,
          deletedFiles: result.deletedFiles,
          failedDeletions: result.failedDeletions,
          duration: result.duration
        }
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.message,
        error: result.error,
        data: {
          deletedRecords: result.deletedRecords,
          deletedFiles: result.deletedFiles,
          duration: result.duration
        }
      });
    }
  } catch (error) {
    console.error('Error ejecutando limpieza:', error);
    res.status(500).json({
      success: false,
      message: 'Error ejecutando limpieza',
      error: error.message
    });
  }
}

// Obtener estadísticas de limpieza (solo admins)
export async function getCleanupStats(req, res) {
  try {
    const stats = await CleanupService.getCleanupStats();
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error obteniendo estadísticas de limpieza:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo estadísticas de limpieza',
      error: error.message
    });
  }
}

// Obtener logs de limpieza (solo admins)
export async function getCleanupLogs(req, res) {
  try {
    const { days = 7 } = req.query;
    const logs = await CleanupService.getCleanupLogs(parseInt(days));
    
    res.json({
      success: true,
      data: logs
    });
  } catch (error) {
    console.error('Error obteniendo logs de limpieza:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo logs de limpieza',
      error: error.message
    });
  }
}
