-- Crear tabla entidad_origen en la base de datos luma_demo
CREATE TABLE IF NOT EXISTS entidad_origen (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  INDEX idx_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertar los datos de entidades bancarias
INSERT INTO entidad_origen (nombre) VALUES
('Bancolombia'),
('BBVA'),
('Banco de Bogotá'),
('DaviPlata'),
('Davivienda'),
('Banco Finandina'),
('Banco de Occidente'),
('Banco Falabella'),
('Banco Av Villas'),
('Nequi'),
('Banco Caja Social'),
('Banco Colpatria'),
('Scotiabank Colpatria'),
('Banco Popular');

