-- Agregar sistema de versionamiento para cotizaciones
-- Este script agrega los campos necesarios para el control de versiones de cotizaciones

-- No usar USE statement ya que la conexión ya está en la BD correcta

-- 1. Agregar campo origin_quote_id a la tabla quotes (si no existe)
-- Verificar si la columna existe antes de agregarla
SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
               WHERE TABLE_SCHEMA = DATABASE() 
               AND TABLE_NAME = 'quotes' 
               AND COLUMN_NAME = 'origin_quote_id');

SET @sqlstmt := IF(@exist = 0, 
  'ALTER TABLE quotes ADD COLUMN origin_quote_id INT NULL COMMENT ''ID de la cotización original (versión 1)'' AFTER id',
  'SELECT ''Column origin_quote_id already exists'' AS msg');
PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;

-- Agregar índice si no existe
SET @indexExist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS 
                    WHERE TABLE_SCHEMA = DATABASE() 
                    AND TABLE_NAME = 'quotes' 
                    AND INDEX_NAME = 'idx_origin_quote_id');
                    
SET @sqlstmt := IF(@indexExist = 0,
  'ALTER TABLE quotes ADD INDEX idx_origin_quote_id (origin_quote_id)',
  'SELECT ''Index idx_origin_quote_id already exists'' AS msg');
PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;

-- 2. El campo version ya existe en la tabla quotes, solo nos aseguramos de que tenga valor por defecto
ALTER TABLE quotes 
MODIFY COLUMN version INT DEFAULT 1 NOT NULL COMMENT 'Número de versión de la cotización';

-- 3. Crear tabla quote_versions para control de historial de versiones
CREATE TABLE IF NOT EXISTS quote_versions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  quote_id INT NOT NULL COMMENT 'ID de la cotización original (versión 1)',
  quote_version_id INT NOT NULL COMMENT 'ID de la nueva versión de cotización',
  version INT NOT NULL COMMENT 'Número de versión',
  created_by INT COMMENT 'Usuario que creó esta versión',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT COMMENT 'Notas sobre los cambios en esta versión',
  INDEX idx_quote_id (quote_id),
  INDEX idx_quote_version_id (quote_version_id),
  INDEX idx_version (version),
  FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE,
  FOREIGN KEY (quote_version_id) REFERENCES quotes(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Tabla de control de versiones de cotizaciones';

-- 4. Actualizar las cotizaciones existentes sin origin_quote_id
-- (Las que no tienen origin_quote_id son versiones originales)
UPDATE quotes 
SET origin_quote_id = NULL 
WHERE origin_quote_id IS NULL OR origin_quote_id = 0;

-- 5. Asegurar que el campo version tenga valor 1 para cotizaciones sin versionamiento previo
UPDATE quotes 
SET version = 1 
WHERE version IS NULL OR version = 0;

