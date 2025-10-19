-- Script para crear las tablas necesarias para el módulo de Cotizaciones Tienda
-- Base de datos: luma_demo

-- Tabla de estados de cotizaciones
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

-- Tabla de centros de costo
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

-- Tabla de cotizaciones (si no existe)
CREATE TABLE IF NOT EXISTS quotes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    total DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    subtotal DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    impuestos DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    descuentos DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    created_by INT NOT NULL,
    estado INT NOT NULL DEFAULT 1,
    fecha_vencimiento DATE,
    tipo_inmueble VARCHAR(100),
    unidad_negocio VARCHAR(100),
    centro_costo INT,
    motivo_anulacion TEXT,
    observaciones TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (estado) REFERENCES quote_status(id) ON DELETE RESTRICT,
    FOREIGN KEY (centro_costo) REFERENCES cost_center(id) ON DELETE SET NULL,
    
    INDEX idx_client_id (client_id),
    INDEX idx_created_by (created_by),
    INDEX idx_estado (estado),
    INDEX idx_fecha_vencimiento (fecha_vencimiento),
    INDEX idx_created_at (created_at)
);

-- Tabla de detalles de cotizaciones (productos/servicios)
CREATE TABLE IF NOT EXISTS quote_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    quote_id INT NOT NULL,
    product_id INT,
    descripcion VARCHAR(500) NOT NULL,
    cantidad DECIMAL(10,2) NOT NULL DEFAULT 1.00,
    precio_unitario DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    descuento_porcentaje DECIMAL(5,2) DEFAULT 0.00,
    descuento_valor DECIMAL(15,2) DEFAULT 0.00,
    subtotal DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
    
    INDEX idx_quote_id (quote_id),
    INDEX idx_product_id (product_id)
);

-- Crear índices adicionales para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_quotes_fecha_vencimiento ON quotes(fecha_vencimiento);
CREATE INDEX IF NOT EXISTS idx_quotes_unidad_negocio ON quotes(unidad_negocio);
CREATE INDEX IF NOT EXISTS idx_quotes_tipo_inmueble ON quotes(tipo_inmueble);
CREATE INDEX IF NOT EXISTS idx_quotes_centro_costo ON quotes(centro_costo);

-- Insertar datos de prueba (opcional - solo para desarrollo)
-- INSERT IGNORE INTO quotes (client_id, total, subtotal, created_by, estado, fecha_vencimiento, tipo_inmueble, unidad_negocio, centro_costo) VALUES
-- (1, 1500000.00, 1500000.00, 1, 2, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'Casa', 'Residencial', 2),
-- (2, 2500000.00, 2500000.00, 1, 3, DATE_ADD(CURDATE(), INTERVAL 15 DAY), 'Apartamento', 'Residencial', 2),
-- (3, 800000.00, 800000.00, 1, 4, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'Oficina', 'Comercial', 3);

-- Verificar que las tablas se crearon correctamente
SELECT 'Tablas creadas exitosamente' as status;
SELECT COUNT(*) as quote_status_count FROM quote_status;
SELECT COUNT(*) as cost_center_count FROM cost_center;
SELECT COUNT(*) as quotes_count FROM quotes;
