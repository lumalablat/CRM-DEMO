-- Crear tabla cash_transactions en la base de datos luma_demo
CREATE TABLE IF NOT EXISTS cash_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cash_receipt_id INT NOT NULL,
  medio_pago INT NOT NULL COMMENT 'tipo_transaccion.id',
  entidad INT NOT NULL COMMENT 'entidad_origen.id',
  transaccion VARCHAR(100) NOT NULL COMMENT 'Nro de Transacción',
  valor DECIMAL(15,2) NOT NULL COMMENT 'Valor de la transacción',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  INDEX idx_cash_receipt_id (cash_receipt_id),
  INDEX idx_medio_pago (medio_pago),
  INDEX idx_entidad (entidad),
  FOREIGN KEY (cash_receipt_id) REFERENCES cash_receipts(id) ON DELETE CASCADE,
  FOREIGN KEY (medio_pago) REFERENCES tipo_transaccion(id),
  FOREIGN KEY (entidad) REFERENCES entidad_origen(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

