-- Script para agregar tablas faltantes para el módulo de Cotizaciones Tienda
-- Base de datos: luma_demo

-- Tabla de estados de cotizaciones (si no existe)
CREATE TABLE IF NOT EXISTS quote_status (
    id INT AUTO_INCREMENT PRIMARY KEY,
    estado VARCHAR(100) NOT NULL UNIQUE,
    descripcion TEXT,
    color VARCHAR(20) DEFAULT '#6B7280',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insertar estados por defecto
INSERT IGNORE INTO quote_status (id, estado, descripcion, color) VALUES
(1, 'Borrador', 'Cotización en proceso de creación', '#6B7280'),
(2, 'En proceso de aprobación', 'Cotización enviada para aprobación', '#F59E0B'),
(3, 'Convertida a pedido', 'Cotización aprobada y convertida en pedido', '#10B981'),
(4, 'Anulada', 'Cotización cancelada o anulada', '#EF4444'),
(5, 'Vencida', 'Cotización que ha superado su fecha de vencimiento', '#DC2626');

-- Tabla de centros de costo (si no existe)
CREATE TABLE IF NOT EXISTS cost_center (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(200) NOT NULL,
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insertar centros de costo por defecto
INSERT IGNORE INTO cost_center (id, codigo, nombre, descripcion) VALUES
(1, 'CC001', 'Centro Principal', 'Centro de costo principal de la empresa'),
(2, 'CC002', 'Ventas Tienda', 'Centro de costo para ventas de tienda'),
(3, 'CC003', 'Ventas Proyectos', 'Centro de costo para ventas de proyectos'),
(4, 'CC004', 'Marketing', 'Centro de costo para actividades de marketing'),
(5, 'CC005', 'Administración', 'Centro de costo para gastos administrativos');

-- Verificar que las tablas se crearon correctamente
SELECT 'Tablas agregadas exitosamente' as status;
SELECT COUNT(*) as quote_status_count FROM quote_status;
SELECT COUNT(*) as cost_center_count FROM cost_center;
