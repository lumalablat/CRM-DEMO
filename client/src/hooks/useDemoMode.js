import { useState, useEffect } from 'react';
import { isDemoMode, setDemoMode as setDemoModeStorage } from '../services/mockService.js';

// Hook para manejar el modo demo
export const useDemoMode = () => {
  const [demoMode, setDemoModeState] = useState(false);

  useEffect(() => {
    setDemoModeState(isDemoMode());
  }, []);

  const setDemoMode = (enabled) => {
    setDemoModeState(enabled);
    setDemoModeStorage(enabled);
    
    // Recargar la página para aplicar cambios
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        window.location.reload();
      }, 500);
    }
  };

  const toggleDemoMode = () => {
    setDemoMode(!demoMode);
  };

  return {
    demoMode,
    setDemoMode,
    toggleDemoMode
  };
};
