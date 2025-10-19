-- Script para crear la tabla de recibos de caja tienda
-- Base de datos: luma_demo

CREATE TABLE IF NOT EXISTS cash_receipts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  consecutivo VARCHAR(50) UNIQUE,
  client_id INT NOT NULL,
  order_id INT,
  created_by INT,
  updated_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Información del recibo
  fecha_recibo DATE NOT NULL,
  monto DECIMAL(15,2) NOT NULL DEFAULT 0,
  metodo_pago ENUM('efectivo', 'tarjeta', 'transferencia', 'cheque', 'consignacion') DEFAULT 'efectivo',
  numero_transaccion VARCHAR(100),
  banco VARCHAR(100),
  
  -- Información de negocio
  unidad_negocio VARCHAR(100),
  centro_costo INT,
  
  -- Estado y seguimiento
  estado ENUM('pendiente', 'pagado', 'anulado') DEFAULT 'pendiente',
  motivo_anulacion TEXT,
  observaciones TEXT,
  
  -- Archivos adjuntos
  comprobante_url VARCHAR(500),
  
  -- Índices
  INDEX idx_client_id (client_id),
  INDEX idx_order_id (order_id),
  INDEX idx_estado (estado),
  INDEX idx_fecha_recibo (fecha_recibo),
  INDEX idx_created_by (created_by),
  INDEX idx_unidad_negocio (unidad_negocio),
  INDEX idx_centro_costo (centro_costo),
  
  -- Relaciones
  FOREIGN KEY (client_id) REFERENCES clients(id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (centro_costo) REFERENCES cost_center(id)
);

-- El índice para consecutivo ya está incluido en la tabla como UNIQUE

-- Insertar datos de ejemplo (opcional - solo para desarrollo)
-- INSERT INTO cash_receipts (consecutivo, client_id, fecha_recibo, monto, metodo_pago, unidad_negocio, centro_costo, estado, created_by) VALUES
-- ('RC-2025-001', 1, '2025-01-15', 500000.00, 'transferencia', 'F', 2, 'pagado', 1),
-- ('RC-2025-002', 2, '2025-01-16', 750000.00, 'efectivo', 'L', 2, 'pagado', 1),
-- ('RC-2025-003', 3, '2025-01-17', 300000.00, 'tarjeta', 'F', 2, 'pendiente', 1);

-- Verificar que la tabla se creó correctamente
SELECT 'Tabla cash_receipts creada exitosamente' as status;
SELECT COUNT(*) as receipts_count FROM cash_receipts;

