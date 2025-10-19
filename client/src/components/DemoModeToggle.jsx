import { useState } from 'react';
import { FiSettings, FiRefreshCw, FiDatabase, FiAlertTriangle } from 'react-icons/fi';
import { useDemoMode } from '../hooks/useDemoMode.js';
import { resetDemoData } from '../services/mockService.js';
import { toast } from 'react-hot-toast';

const DemoModeToggle = () => {
  const { demoMode, toggleDemoMode } = useDemoMode();
  const [showResetModal, setShowResetModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const handleResetDemo = async () => {
    setIsResetting(true);
    try {
      const success = resetDemoData();
      if (success) {
        toast.success('Datos demo restaurados correctamente');
        setShowResetModal(false);
        // Recargar la página para aplicar cambios
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        toast.error('Error al restaurar datos demo');
      }
    } catch (error) {
      toast.error('Error al restaurar datos demo');
    } finally {
      setIsResetting(false);
    }
  };

  const handleToggleDemo = () => {
    toggleDemoMode();
    toast.success(demoMode ? 'Modo demo desactivado' : 'Modo demo activado');
  };

  return (
    <>
      {/* Botón principal del toggle */}
      <div className="flex items-center space-x-2">
        <button
          onClick={handleToggleDemo}
          className={`flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
            demoMode
              ? 'bg-turquoise-medium text-white hover:bg-turquoise-light'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
          title={demoMode ? 'Desactivar modo demo' : 'Activar modo demo'}
        >
          <FiDatabase className="w-4 h-4 mr-2" />
          {demoMode ? 'Modo Demo ON' : 'Modo Demo OFF'}
        </button>

        {demoMode && (
          <button
            onClick={() => setShowResetModal(true)}
            className="flex items-center px-3 py-2 rounded-lg text-sm font-medium bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition-all duration-200"
            title="Resetear datos demo"
          >
            <FiRefreshCw className="w-4 h-4 mr-2" />
            Reset Demo
          </button>
        )}
      </div>

      {/* Modal de confirmación para reset */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center mb-4">
              <FiAlertTriangle className="w-6 h-6 text-yellow-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">
                Resetear Datos Demo
              </h3>
            </div>
            
            <p className="text-gray-600 mb-6">
              ¿Estás seguro de que quieres restaurar todos los datos demo a su estado original? 
              Esta acción eliminará todos los cambios realizados durante la sesión actual.
            </p>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
                disabled={isResetting}
              >
                Cancelar
              </button>
              <button
                onClick={handleResetDemo}
                disabled={isResetting}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {isResetting ? (
                  <>
                    <FiRefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Reseteando...
                  </>
                ) : (
                  'Resetear Datos'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default DemoModeToggle;
