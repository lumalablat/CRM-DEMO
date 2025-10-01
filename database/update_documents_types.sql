-- Actualizar tabla documents_types con los tipos de documentos
-- Este script actualiza los registros existentes e inserta los nuevos sin duplicar

-- Insertar o actualizar tipos de documentos
INSERT INTO documents_types (tipo, nombre) VALUES 
('A', 'Nit'),
('B', 'Certificado Cabildo'),
('C', 'Cédula de Ciudadanía'),
('E', 'Cédula de Extranjería'),
('F', 'Tarjeta Profesional'),
('L', 'Servicio Nacional de Pruebas'),
('M', 'Menor sin identificación'),
('N', 'Número por Secretaría de Educación'),
('O', 'Número de Identificación Personal'),
('P', 'Pasaporte'),
('R', 'Registro Civil'),
('S', 'Adulto sin Identificación'),
('T', 'Cédula del Tutor'),
('U', 'Número Único de Identificación'),
('V', 'Visa'),
('X', 'Tercero del Exterior sin ID (43)'),
('Z', 'Tercero del Exterior con ID (42)')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

-- Verificar los resultados
SELECT * FROM documents_types ORDER BY tipo;
