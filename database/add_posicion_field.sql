-- Agregar campo posicion a model_has_products
-- Este campo se usará para ordenar productos dentro de cada espacio

-- Verificar si la columna ya existe antes de agregarla
SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
               WHERE TABLE_SCHEMA = 'luma_demo' 
               AND TABLE_NAME = 'model_has_products' 
               AND COLUMN_NAME = 'posicion');

SET @sqlstmt := IF(@exist = 0, 
    'ALTER TABLE model_has_products ADD COLUMN posicion INT NULL COMMENT "Posición del producto dentro del espacio"', 
    'SELECT "Columna posicion ya existe" as mensaje');

PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Crear índice para mejorar performance en ordenamiento
SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS 
               WHERE TABLE_SCHEMA = 'luma_demo' 
               AND TABLE_NAME = 'model_has_products' 
               AND INDEX_NAME = 'idx_model_has_products_posicion');

SET @sqlstmt := IF(@exist = 0, 
    'CREATE INDEX idx_model_has_products_posicion ON model_has_products(model_id, espacio_id, posicion)', 
    'SELECT "Índice idx_model_has_products_posicion ya existe" as mensaje');

PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Asignar posiciones a registros existentes basándose en el orden de creación
-- Esto es para datos históricos que no tienen posición asignada
UPDATE model_has_products 
SET posicion = (
    SELECT row_number 
    FROM (
        SELECT id, 
               ROW_NUMBER() OVER (
                   PARTITION BY model_id, espacio_id 
                   ORDER BY id ASC
               ) as row_number
        FROM model_has_products 
        WHERE deleted_at IS NULL
    ) as ranked
    WHERE ranked.id = model_has_products.id
)
WHERE posicion IS NULL 
  AND deleted_at IS NULL;

-- Mostrar resumen de la migración
SELECT 
    'Migración completada' as status,
    COUNT(*) as total_registros,
    COUNT(CASE WHEN posicion IS NOT NULL THEN 1 END) as registros_con_posicion,
    COUNT(CASE WHEN posicion IS NULL THEN 1 END) as registros_sin_posicion
FROM model_has_products 
WHERE deleted_at IS NULL;
