import CleanupService from '../services/cleanupService.js';

class CleanupScheduler {
  constructor() {
    this.isRunning = false;
    this.intervalId = null;
    this.cleanupInterval = 24 * 60 * 60 * 1000; // 24 horas en milisegundos
  }

  start() {
    if (this.isRunning) {
      console.log('🧹 El programador de limpieza ya está ejecutándose');
      return;
    }

    console.log('🧹 Iniciando programador de limpieza automática...');
    this.isRunning = true;

    // Ejecutar limpieza inmediatamente al iniciar (opcional)
    this.performScheduledCleanup();

    // Programar limpieza diaria
    this.intervalId = setInterval(() => {
      this.performScheduledCleanup();
    }, this.cleanupInterval);

    console.log('✅ Programador de limpieza iniciado - ejecutándose cada 24 horas');
  }

  stop() {
    if (!this.isRunning) {
      console.log('🧹 El programador de limpieza no está ejecutándose');
      return;
    }

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = false;
    console.log('🛑 Programador de limpieza detenido');
  }

  async performScheduledCleanup() {
    try {
      console.log('🧹 Ejecutando limpieza programada...');
      const result = await CleanupService.performCleanup();
      
      if (result.success) {
        console.log('✅ Limpieza programada completada:', {
          deletedRecords: result.deletedRecords,
          deletedFiles: result.deletedFiles,
          duration: result.duration
        });
      } else {
        console.error('❌ Error en limpieza programada:', result.error);
      }
    } catch (error) {
      console.error('❌ Error ejecutando limpieza programada:', error);
    }
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      nextExecution: this.isRunning ? new Date(Date.now() + this.cleanupInterval) : null,
      interval: this.cleanupInterval
    };
  }

  // Método para ejecutar limpieza manual desde el programador
  async runManualCleanup() {
    console.log('🧹 Ejecutando limpieza manual desde programador...');
    return await this.performScheduledCleanup();
  }
}

export default new CleanupScheduler();
