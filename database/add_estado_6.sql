-- Script para agregar el estado 6 a la tabla quote_status
-- Base de datos: luma_demo

-- Agregar estado 6 para cotizaciones nuevas
INSERT IGNORE INTO quote_status (id, estado, descripcion, color) VALUES
(6, 'Nueva', 'Cotización recién creada', '#3B82F6');

-- Verificar que el estado se agregó correctamente
SELECT 'Estado 6 agregado exitosamente' as status;
SELECT * FROM quote_status WHERE id = 6;

