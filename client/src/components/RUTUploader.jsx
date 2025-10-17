import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { FiUpload, FiFile, FiX, FiCheck, FiAlertCircle } from 'react-icons/fi';

const RUTUploader = ({ onDataExtracted, onError }) => {
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [error, setError] = useState(null);

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setError(null);
    setUploading(true);
    setUploadedFile(file);

    try {
      const formData = new FormData();
      formData.append('rut', file);

      const response = await fetch('/api/rut/upload-rut', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        console.log('✅ RUT procesado exitosamente:', result.datos);
        console.log('📁 Información del archivo:', result.archivo);
        // Incluir información del archivo en los datos
        const datosCompletos = {
          ...result.datos,
          rut: result.archivo.ruta,
          archivo_nombre: result.archivo.nombre
        };
        onDataExtracted(datosCompletos);
        setError(null);
      } else {
        throw new Error(result.error || 'Error procesando el archivo');
      }
    } catch (err) {
      console.error('❌ Error procesando RUT:', err);
      setError(err.message);
      onError(err);
    } finally {
      setUploading(false);
    }
  }, [onDataExtracted, onError]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024, // 5MB
    onDropRejected: (fileRejections) => {
      const rejection = fileRejections[0];
      if (rejection.errors[0].code === 'file-too-large') {
        setError('El archivo es demasiado grande. Máximo 5MB.');
      } else if (rejection.errors[0].code === 'file-invalid-type') {
        setError('Solo se permiten archivos PDF.');
      } else {
        setError('Error al subir el archivo.');
      }
    }
  });

  const clearFile = () => {
    setUploadedFile(null);
    setError(null);
  };

  return (
    <div className="w-full">
      {/* Área de drop */}
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
          ${isDragActive 
            ? 'border-lime-500 bg-lime-50' 
            : 'border-gray-300 hover:border-lime-400 hover:bg-gray-50'
          }
          ${uploading ? 'pointer-events-none opacity-50' : ''}
        `}
      >
        <input {...getInputProps()} />
        
        {uploading ? (
          <div className="flex flex-col items-center space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-lime-500"></div>
            <p className="text-sm text-gray-600">Procesando RUT...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-3">
            <FiUpload className="h-8 w-8 text-gray-400" />
            <div>
              <p className="text-sm font-medium text-gray-700">
                {isDragActive 
                  ? 'Suelta el archivo aquí' 
                  : 'Arrastra un archivo RUT aquí o haz clic para seleccionar'
                }
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Solo archivos PDF, máximo 5MB
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Archivo subido */}
      {uploadedFile && !uploading && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FiFile className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-green-800">
                {uploadedFile.name}
              </span>
              <FiCheck className="h-4 w-4 text-green-600" />
            </div>
            <button
              onClick={clearFile}
              className="text-green-600 hover:text-green-800"
            >
              <FiX className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <FiAlertCircle className="h-4 w-4 text-red-600" />
            <span className="text-sm text-red-800">{error}</span>
          </div>
        </div>
      )}

    </div>
  );
};

export default RUTUploader;
