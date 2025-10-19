-- Crear tabla tipo_transaccion en la base de datos luma_demo
CREATE TABLE IF NOT EXISTS tipo_transaccion (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  banco INT NOT NULL,
  id_sag INT NOT NULL,
  codigo_sag VARCHAR(10) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  INDEX idx_nombre (nombre),
  INDEX idx_id_sag (id_sag),
  INDEX idx_codigo_sag (codigo_sag)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertar los datos
INSERT INTO tipo_transaccion (nombre, banco, id_sag, codigo_sag) VALUES
('Datáfono Envigado', 11100510, 1, '01'),
('Datáfono Poblado', 11100510, 2, '02'),
('Link de pago', 11100505, 7, '07'),
('Transferencia Envigado', 11100505, 3, '03'),
('Transferencia Poblado', 11100510, 4, '04'),
('Efectivo Envigado', 11100505, 5, '05'),
('Efectivo Poblado', 11100510, 8, '08'),
('Página Web - Pasarela', 11100505, 6, '06'),
('ADDI', 13050510, 9, '09'),
('Consginación bancaria Poblado', 11100510, 11, '11'),
('Consginación bancaria Envigado', 11100505, 12, '12'),
('Link de pago lumen', 11200505, 14, '14');
