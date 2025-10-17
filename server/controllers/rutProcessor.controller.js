import multer from 'multer';
import pdfParse from 'pdf-parse';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import db from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuración de multer para subir archivos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads/ruts');
    // Crear directorio si no existe
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Generar nombre único: timestamp + random
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1E9);
    const filename = `rut_${timestamp}_${random}.pdf`;
    cb(null, filename);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB límite
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos PDF'), false);
    }
  }
});

// Función auxiliar para buscar valor después de etiqueta
function buscarCampo(etiqueta, texto) {
  // Busca el patrón: "etiqueta" seguido de salto de línea y el valor
  const regex = new RegExp(`${etiqueta}[\\s\\n]+([^\\n]+)`, 'i');
  const match = texto.match(regex);
  return match ? match[1].trim() : null;
}

// Función principal de procesamiento basada en patrones específicos del RUT
function procesarRUTAvanzado(texto) {
  console.log('=== TEXTO COMPLETO DEL PDF ===');
  console.log(texto);
  console.log('=== FIN TEXTO PDF ===');
  
  const datos = {};
  
  // Dividir en líneas para análisis más preciso
  const lineas = texto.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  
  console.log('=== LÍNEAS DEL PDF ===');
  lineas.forEach((linea, i) => console.log(`${i}: ${linea}`));
  console.log('=== FIN LÍNEAS ===');
  
  // Buscar patrones específicos basados en el formato real del RUT
  
  // 1. TIPO DE DOCUMENTO - Buscar "Cédula de Ciudadanía" específicamente
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    if (linea.includes('Cédula de Ciudadanía')) {
      datos.tipo_documento = 'Cédula de Ciudadanía';
      console.log('✅ Tipo documento encontrado:', datos.tipo_documento);
      break;
    }
  }
  
  // 2. DOCUMENTO Y DÍGITO VERIFICACIÓN - Buscar el patrón específico del RUT
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    
    // Buscar patrón específico: 11 dígitos (10 + 1 DV) como "11524505874"
    const documentoCompletoMatch = linea.match(/^(\d{10})(\d)$/);
    if (documentoCompletoMatch) {
      datos.documento = documentoCompletoMatch[1];
      datos.digito_verificacion = documentoCompletoMatch[2];
      console.log('✅ Documento completo encontrado:', datos.documento, 'DV:', datos.digito_verificacion);
      break;
    }
    
    // Buscar patrón con espacios: "1 1 5 2 4 5 0 5 8 7 4"
    const documentoEspaciadoMatch = linea.match(/^([\d\s]+)$/);
    if (documentoEspaciadoMatch) {
      const numeros = linea.replace(/\s/g, '');
      if (numeros.length === 11) {
        datos.documento = numeros.substring(0, 10);
        datos.digito_verificacion = numeros.substring(10, 11);
        console.log('✅ Documento con espacios encontrado:', datos.documento, 'DV:', datos.digito_verificacion);
        break;
      }
    }
  }
  
  // 3. NOMBRES COMPLETOS - Buscar patrón "APELLIDO1 APELLIDO2 NOMBRE1 NOMBRE2"
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    
    // Patrón específico: 4 palabras en mayúsculas separadas por espacios
    const nombresCompletoMatch = linea.match(/^([A-ZÁÉÍÓÚÑ]+)\s+([A-ZÁÉÍÓÚÑ]+)\s+([A-ZÁÉÍÓÚÑ]+)\s+([A-ZÁÉÍÓÚÑ]+)$/);
    if (nombresCompletoMatch) {
      datos.primer_apellido = nombresCompletoMatch[1];
      datos.segundo_apellido = nombresCompletoMatch[2];
      datos.primer_nombre = nombresCompletoMatch[3];
      datos.segundo_nombre = nombresCompletoMatch[4];
      console.log('✅ Nombres completos encontrados:', {
        primer_apellido: datos.primer_apellido,
        segundo_apellido: datos.segundo_apellido,
        primer_nombre: datos.primer_nombre,
        segundo_nombre: datos.segundo_nombre
      });
      break;
    }
  }
  
  // 4. NATURALEZA - Buscar "Persona natural" o "Persona jurídica"
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    const lineaLower = linea.toLowerCase();
    
    if (lineaLower.includes('persona natural') || lineaLower.includes('sucesión ilíquida')) {
      datos.naturaleza = 'N';
      console.log('✅ Naturaleza: Persona Natural');
      break;
    } else if (lineaLower.includes('persona jurídica')) {
      datos.naturaleza = 'J';
      console.log('✅ Naturaleza: Persona Jurídica');
      break;
    }
  }
  
  // 5. RAZÓN SOCIAL - Para personas jurídicas, buscar después de "Razón social"
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    if (linea.toLowerCase().includes('razón social') && i + 1 < lineas.length) {
      const siguienteLinea = lineas[i + 1];
      if (siguienteLinea && !siguienteLinea.match(/^\d+\./)) {
        datos.razon_social = siguienteLinea;
        console.log('✅ Razón social encontrada:', datos.razon_social);
        break;
      }
    }
  }
  
  // Ciudad eliminada - no se detecta desde el PDF
  
  console.log('📋 Datos extraídos:', datos);
  return datos;
}

// Método alternativo para PDFs con formato diferente
function procesarRUTAlternativo(texto) {
  const lineas = texto.split('\n').map(l => l.trim()).filter(l => l);
  
  console.log('=== LÍNEAS DEL PDF ===');
  lineas.forEach((linea, i) => console.log(`${i}: ${linea}`));
  console.log('=== FIN LÍNEAS ===');
  
  const datos = {};
  
  // Buscar línea por línea
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    
    // Tipo de documento
    if (linea.includes('Cédula de Ciudadanía')) {
      datos.tipo_documento = 'Cédula de Ciudadanía';
    } else if (linea.includes('NIT')) {
      datos.tipo_documento = 'NIT';
    }
    
    // DOCUMENTO: Buscar 4 líneas después de "CLASIFICACIÓN"
    if (linea.includes('CLASIFICACIÓN') && !datos.documento && i + 4 < lineas.length) {
      const lineaDocumento = lineas[i + 4];
      console.log(`🔍 Buscando documento en línea ${i + 4} después de CLASIFICACIÓN en línea ${i}: "${lineaDocumento}"`);
      
      // Buscar patrón de 8-11 dígitos consecutivos
      const documentoMatch = lineaDocumento.match(/^(\d{8,11})$/);
      if (documentoMatch) {
        const numeroCompleto = documentoMatch[1];
        console.log(`📄 Número encontrado: ${numeroCompleto} (${numeroCompleto.length} dígitos)`);
        
        if (numeroCompleto.length === 8) {
          // 8 dígitos: 7 dígitos documento + 1 DV (ej: 82118849 -> 8211884 + 9)
          datos.documento = numeroCompleto.substring(0, 7);
          datos.digito_verificacion = numeroCompleto.substring(7, 8);
        } else if (numeroCompleto.length === 9) {
          // 9 dígitos: 8 dígitos documento + 1 DV
          datos.documento = numeroCompleto.substring(0, 8);
          datos.digito_verificacion = numeroCompleto.substring(8, 9);
        } else if (numeroCompleto.length === 10) {
          // 10 dígitos: 9 dígitos documento + 1 DV
          datos.documento = numeroCompleto.substring(0, 9);
          datos.digito_verificacion = numeroCompleto.substring(9, 10);
        } else if (numeroCompleto.length === 11) {
          // 11 dígitos: 10 dígitos documento + 1 DV
          datos.documento = numeroCompleto.substring(0, 10);
          datos.digito_verificacion = numeroCompleto.substring(10, 11);
        }
        console.log(`✅ Documento encontrado 4 líneas después de CLASIFICACIÓN:`, datos.documento, 'DV:', datos.digito_verificacion);
      } else {
        console.log(`❌ No se encontró patrón de documento en línea ${i + 4}: "${lineaDocumento}"`);
      }
    }
    
    // NOMBRES: Buscar antes de "CONTRIBUYENTE"
    if (linea.includes('CONTRIBUYENTE') && i > 0) {
      // Buscar hacia atrás hasta encontrar la línea con nombres
      for (let j = i - 1; j >= 0; j--) {
        const lineaNombres = lineas[j];
        // Buscar patrón: APELLIDO1 APELLIDO2 NOMBRE1 NOMBRE2 (4 palabras en mayúsculas)
        const nombresMatch = lineaNombres.match(/^([A-ZÁÉÍÓÚÑ]+)\s+([A-ZÁÉÍÓÚÑ]+)\s+([A-ZÁÉÍÓÚÑ]+)\s+([A-ZÁÉÍÓÚÑ]+)$/);
        if (nombresMatch) {
          datos.primer_apellido = nombresMatch[1];
          datos.segundo_apellido = nombresMatch[2];
          datos.primer_nombre = nombresMatch[3];
          datos.segundo_nombre = nombresMatch[4];
          console.log('✅ Nombres encontrados antes de CONTRIBUYENTE:', {
            primer_apellido: datos.primer_apellido,
            segundo_apellido: datos.segundo_apellido,
            primer_nombre: datos.primer_nombre,
            segundo_nombre: datos.segundo_nombre
          });
          break;
        }
        // También buscar patrón con 3 palabras (sin segundo nombre)
        const nombres3Match = lineaNombres.match(/^([A-ZÁÉÍÓÚÑ]+)\s+([A-ZÁÉÍÓÚÑ]+)\s+([A-ZÁÉÍÓÚÑ]+)$/);
        if (nombres3Match) {
          datos.primer_apellido = nombres3Match[1];
          datos.segundo_apellido = nombres3Match[2];
          datos.primer_nombre = nombres3Match[3];
          datos.segundo_nombre = '';
          console.log('✅ Nombres encontrados (3 palabras) antes de CONTRIBUYENTE:', {
            primer_apellido: datos.primer_apellido,
            segundo_apellido: datos.segundo_apellido,
            primer_nombre: datos.primer_nombre,
            segundo_nombre: datos.segundo_nombre
          });
          break;
        }
      }
    }
    
    // Tipo de contribuyente
    if (linea.toLowerCase().includes('persona natural') || 
        linea.toLowerCase().includes('sucesión ilíquida')) {
      datos.naturaleza = 'N';
      console.log('✅ Naturaleza: Persona Natural');
    } else if (linea.toLowerCase().includes('persona jurídica')) {
      datos.naturaleza = 'J';
      console.log('✅ Naturaleza: Persona Jurídica');
    }
  }
  
  console.log('📋 Datos extraídos (método alternativo):', datos);
  return datos;
}

// Función para mapear datos con la base de datos
async function mapearDatosConDB(datos) {
  const datosMapeados = { ...datos };
  
  try {
    // Mapear ciudad (case-insensitive)
    if (datos.ciudad) {
      const [ciudades] = await db.execute(
        'SELECT id, name FROM cities WHERE LOWER(name) = LOWER(?)',
        [datos.ciudad]
      );
      if (ciudades.length > 0) {
        datosMapeados.ciudad = ciudades[0].id;
        datosMapeados.ciudad_nombre = ciudades[0].name;
      }
    }
    
    // Mapear tipo documento
    if (datos.tipo_documento) {
      const [docTypes] = await db.execute(
        'SELECT tipo, nombre FROM documents_types WHERE LOWER(nombre) = LOWER(?)',
        [datos.tipo_documento]
      );
      if (docTypes.length > 0) {
        datosMapeados.tipo_documento = docTypes[0].tipo;
        datosMapeados.tipo_documento_nombre = docTypes[0].nombre;
      }
    }
    
    console.log('🗺️ Datos mapeados con DB:', datosMapeados);
    
  } catch (error) {
    console.error('❌ Error mapeando datos con DB:', error);
  }

  return datosMapeados;
}

// Endpoint temporal para testing y debugging
export const testRUT = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No se proporcionó archivo PDF' 
      });
    }
    
    const pdfPath = req.file.path;
    console.log('📁 Archivo subido para testing:', pdfPath);
    
    // Leer y procesar PDF
    const dataBuffer = fs.readFileSync(pdfPath);
    const pdfData = await pdfParse(dataBuffer);
    
    res.json({
      success: true,
      texto_completo: pdfData.text,
      lineas: pdfData.text.split('\n'),
      num_paginas: pdfData.numpages,
      info: pdfData.info
    });
    
  } catch (error) {
    console.error('❌ Error en test RUT:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

// Controlador para subir y procesar RUT
export const uploadRUT = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No se proporcionó archivo PDF' 
      });
    }
    
    const pdfPath = req.file.path;
    console.log('📁 Archivo subido:', pdfPath);
    
    // Leer y procesar PDF
    const dataBuffer = fs.readFileSync(pdfPath);
    const pdfData = await pdfParse(dataBuffer);
    const texto = pdfData.text;
    
    if (!texto || texto.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No se pudo extraer texto del PDF. Verifique que el archivo no esté dañado.' 
      });
    }

    // Procesar texto con regex
    const datosExtraidos = procesarRUTAlternativo(texto);

    // Mapear con base de datos
    const datosMapeados = await mapearDatosConDB(datosExtraidos);

    // Agregar información del archivo
    datosMapeados.archivo_rut = `/uploads/ruts/${req.file.filename}`;
    datosMapeados.archivo_nombre = req.file.originalname;

    res.json({
      success: true,
      datos: datosMapeados,
      archivo: {
        nombre: req.file.originalname,
        ruta: `/uploads/ruts/${req.file.filename}`,
        tamaño: req.file.size
      }
    });

  } catch (error) {
    console.error('❌ Error procesando RUT:', error);
    
    // Limpiar archivo si hay error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      error: 'Error procesando el archivo PDF: ' + error.message 
    });
  }
};

// Middleware de multer
export const uploadMiddleware = upload.single('rut');

// Función para limpiar archivos temporales
export const limpiarArchivo = (filePath) => {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    console.log('🗑️ Archivo temporal eliminado:', filePath);
  }
};
