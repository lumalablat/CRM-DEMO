-- Script para insertar datos de prueba en la tabla quotes
-- Base de datos: luma_demo

-- Insertar cotizaciones de prueba
INSERT IGNORE INTO quotes (
    id, created_by, client_id, subtotal, flete, iva, 
    fecha_vencimiento, tipo_inmueble, unidad_negocio, centro_costo, 
    estado, motivo_anulacion, created_at
) VALUES
(1, 1, 1, 1500000.00, 50000.00, 285000.00, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'Casa', 'Residencial', 'CC002', 'enviada', NULL, NOW()),
(2, 1, 2, 2500000.00, 75000.00, 475000.00, DATE_ADD(CURDATE(), INTERVAL 15 DAY), 'Apartamento', 'Residencial', 'CC002', 'aprobada', NULL, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(3, 1, 3, 800000.00, 25000.00, 152000.00, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'Oficina', 'Comercial', 'CC003', 'anulada', 'Cliente canceló la compra', DATE_SUB(NOW(), INTERVAL 5 DAY)),
(4, 1, 4, 3200000.00, 100000.00, 608000.00, DATE_ADD(CURDATE(), INTERVAL 45 DAY), 'Local', 'Comercial', 'CC003', 'borrador', NULL, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(5, 1, 5, 1800000.00, 60000.00, 342000.00, DATE_ADD(CURDATE(), INTERVAL 20 DAY), 'Bodega', 'Industrial', 'CC003', 'enviada', NULL, NOW()),
(6, 1, 6, 950000.00, 30000.00, 180500.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'Casa', 'Residencial', 'CC002', 'rechazada', NULL, DATE_SUB(NOW(), INTERVAL 10 DAY)),
(7, 1, 7, 2100000.00, 70000.00, 399000.00, DATE_ADD(CURDATE(), INTERVAL 25 DAY), 'Apartamento', 'Residencial', 'CC002', 'aprobada', NULL, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(8, 1, 8, 1200000.00, 40000.00, 228000.00, DATE_ADD(CURDATE(), INTERVAL 35 DAY), 'Oficina', 'Comercial', 'CC003', 'enviada', NULL, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(9, 1, 9, 4500000.00, 150000.00, 855000.00, DATE_ADD(CURDATE(), INTERVAL 60 DAY), 'Local', 'Comercial', 'CC003', 'borrador', NULL, NOW()),
(10, 1, 10, 750000.00, 25000.00, 142500.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'Casa', 'Residencial', 'CC002', 'anulada', 'Precio muy alto para el cliente', DATE_SUB(NOW(), INTERVAL 2 DAY));

-- Verificar que los datos se insertaron
SELECT 'Datos de prueba insertados' as status;
SELECT COUNT(*) as total_quotes FROM quotes;
SELECT estado, COUNT(*) as cantidad FROM quotes GROUP BY estado;
