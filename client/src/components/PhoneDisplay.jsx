import React from 'react';
import { FiPhone } from 'react-icons/fi';

const PhoneDisplay = ({ phoneNumber, customerName, className = "" }) => {
  // Función para detectar si es un dispositivo móvil
  const isMobileDevice = () => {
    const userAgent = navigator.userAgent || navigator.vendor || window.opera;
    
    // Detectar iOS
    if (/iPad|iPhone|iPod/.test(userAgent) && !window.MSStream) {
      return true;
    }
    
    // Detectar Android
    if (/android/i.test(userAgent)) {
      return true;
    }
    
    // Detectar tablets
    if (/tablet|ipad|playbook|silk/i.test(userAgent)) {
      return true;
    }
    
    // Detectar otros dispositivos móviles
    if (/mobile|phone|blackberry|iemobile|opera mini/i.test(userAgent)) {
      return true;
    }
    
    return false;
  };

  // Función para limpiar el número de teléfono
  const cleanPhoneNumber = (phone) => {
    if (!phone) return '';
    
    // Convertir a string si es número
    const phoneStr = String(phone);
    
    // Eliminar espacios, guiones, paréntesis y otros caracteres no numéricos
    let cleaned = phoneStr.replace(/[\s\-\(\)\.]/g, '');
    
    // Si el número no empieza con +57, agregarlo (Colombia)
    if (cleaned && !cleaned.startsWith('+57') && !cleaned.startsWith('57')) {
      cleaned = '+57' + cleaned;
    }
    
    return cleaned;
  };

  // Función para formatear el número para mostrar
  const formatPhoneForDisplay = (phone) => {
    if (!phone) return 'No especificado';
    
    // Convertir a string si es número
    const phoneStr = String(phone);
    
    // Mantener el formato original para mostrar
    return phoneStr;
  };

  const isMobile = isMobileDevice();
  const cleanNumber = cleanPhoneNumber(phoneNumber);
  const displayNumber = formatPhoneForDisplay(phoneNumber);

  // Si no hay número o no es móvil, mostrar como texto normal
  if (!phoneNumber || !isMobile) {
    return (
      <div className={`text-sm text-gray-900 ${className}`}>
        {displayNumber}
      </div>
    );
  }

  // En móviles, mostrar como enlace clicable
  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <a
        href={`tel:${cleanNumber}`}
        className="text-sm text-blue-600 hover:text-blue-800 hover:underline transition-colors duration-200 flex items-center space-x-1"
        title={customerName ? `Llamar a ${customerName}` : 'Llamar'}
      >
        <FiPhone className="h-3 w-3" />
        <span>{displayNumber}</span>
      </a>
    </div>
  );
};

export default PhoneDisplay;
