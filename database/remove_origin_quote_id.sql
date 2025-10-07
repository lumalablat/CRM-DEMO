-- Eliminar campo origin_quote_id (innecesario, ya existe origin_quote)
-- Este campo fue creado por error, usaremos el campo original origin_quote

-- Verificar si origin_quote_id existe antes de eliminarlo
SET @columnExists := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
                      WHERE TABLE_SCHEMA = DATABASE() 
                      AND TABLE_NAME = 'quotes' 
                      AND COLUMN_NAME = 'origin_quote_id');

SET @sqlstmt := IF(@columnExists > 0,
  'ALTER TABLE quotes DROP COLUMN origin_quote_id',
  'SELECT ''Column origin_quote_id does not exist'' AS msg');
PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;

-- Verificar que origin_quote tenga el tipo correcto (INT)
ALTER TABLE quotes 
MODIFY COLUMN origin_quote INT NULL COMMENT 'ID de la cotización original (versión 1)';

-- Crear índice en origin_quote si no existe
SET @indexExists := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS 
                     WHERE TABLE_SCHEMA = DATABASE() 
                     AND TABLE_NAME = 'quotes' 
                     AND INDEX_NAME = 'idx_origin_quote');

SET @sqlstmt2 := IF(@indexExists = 0,
  'CREATE INDEX idx_origin_quote ON quotes(origin_quote)',
  'SELECT ''Index idx_origin_quote already exists'' AS msg');
PREPARE stmt2 FROM @sqlstmt2;
EXECUTE stmt2;

SELECT 'origin_quote_id eliminado, usando origin_quote en su lugar' as resultado;


