-- Migración de products_quotes a model_has_products
-- Este script copia los datos existentes y prepara la estructura

-- PASO 1: Verificar que la tabla model_has_products tenga todos los campos necesarios
-- Si falta algún campo, agregar:

ALTER TABLE model_has_products 
MODIFY COLUMN descuento DECIMAL(10,4) NULL DEFAULT 0 COMMENT 'Porcentaje de descuento (0.05 = 5%)';

ALTER TABLE model_has_products 
MODIFY COLUMN precio DECIMAL(15,2) NULL COMMENT 'Precio unitario del producto';

ALTER TABLE model_has_products 
MODIFY COLUMN valor_descuento DECIMAL(15,2) NULL COMMENT 'Valor en pesos del descuento';

ALTER TABLE model_has_products 
MODIFY COLUMN cantidad INT NULL DEFAULT 1 COMMENT 'Cantidad del producto';

-- Asegurar que model_type existe y tiene valor por defecto
ALTER TABLE model_has_products 
MODIFY COLUMN model_type VARCHAR(255) NULL DEFAULT 'quotes' COMMENT 'Tipo de modelo (quotes, orders, etc)';

-- PASO 2: Migrar datos existentes de products_quotes a model_has_products
-- NOTA: Esto se ejecutará solo si products_quotes tiene datos

INSERT INTO model_has_products (
  model_id,
  model_type,
  product_id,
  componente,
  codigo_producto,
  descripcion_producto,
  observaciones,
  cantidad,
  precio,
  descuento,
  valor_descuento,
  espacio_id,
  deleted_at
)
SELECT 
  pq.quote_id as model_id,
  'quotes' as model_type,
  -- product_id: Si tiene parent_id, es hijo, sino es padre
  -- Para hijos: concatenar parent_id y su propio ID (simplificado por ahora)
  -- Para padres: usar su propio ID
  CASE 
    WHEN pq.parent_id IS NULL THEN pq.id
    ELSE CONCAT(pq.parent_id, pq.id)
  END as product_id,
  -- componente: Solo para hijos, guardar el parent_id
  CASE 
    WHEN pq.parent_id IS NOT NULL THEN pq.parent_id
    ELSE NULL
  END as componente,
  pq.product_code as codigo_producto,
  pq.product_name as descripcion_producto,
  pq.notes as observaciones,
  pq.quantity as cantidad,
  pq.unit_price as precio,
  pq.descuento as descuento,
  -- Calcular valor_descuento: descuento * precio * cantidad
  ROUND(pq.descuento * pq.unit_price * pq.quantity, 2) as valor_descuento,
  NULL as espacio_id,  -- Por ahora NULL, se llenará desde el frontend
  NULL as deleted_at
FROM products_quotes pq
WHERE NOT EXISTS (
  -- Evitar duplicados: solo migrar si no existe ya en model_has_products
  SELECT 1 FROM model_has_products mhp 
  WHERE mhp.model_id = pq.quote_id 
  AND mhp.model_type = 'quotes'
  AND mhp.codigo_producto = pq.product_code
);

-- PASO 3: Crear índices para mejorar performance (solo si no existen)
SET @indexExists1 := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS 
                      WHERE TABLE_SCHEMA = DATABASE() 
                      AND TABLE_NAME = 'model_has_products' 
                      AND INDEX_NAME = 'idx_model_has_products_model');
                      
SET @sqlstmt1 := IF(@indexExists1 = 0,
  'CREATE INDEX idx_model_has_products_model ON model_has_products(model_type, model_id)',
  'SELECT ''Index idx_model_has_products_model already exists'' AS msg');
PREPARE stmt1 FROM @sqlstmt1;
EXECUTE stmt1;

SET @indexExists2 := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS 
                      WHERE TABLE_SCHEMA = DATABASE() 
                      AND TABLE_NAME = 'model_has_products' 
                      AND INDEX_NAME = 'idx_model_has_products_product');
                      
SET @sqlstmt2 := IF(@indexExists2 = 0,
  'CREATE INDEX idx_model_has_products_product ON model_has_products(product_id)',
  'SELECT ''Index idx_model_has_products_product already exists'' AS msg');
PREPARE stmt2 FROM @sqlstmt2;
EXECUTE stmt2;

SET @indexExists3 := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS 
                      WHERE TABLE_SCHEMA = DATABASE() 
                      AND TABLE_NAME = 'model_has_products' 
                      AND INDEX_NAME = 'idx_model_has_products_componente');
                      
SET @sqlstmt3 := IF(@indexExists3 = 0,
  'CREATE INDEX idx_model_has_products_componente ON model_has_products(componente)',
  'SELECT ''Index idx_model_has_products_componente already exists'' AS msg');
PREPARE stmt3 FROM @sqlstmt3;
EXECUTE stmt3;

-- PASO 4: Verificar migración
SELECT 
  'products_quotes' as tabla,
  COUNT(*) as total_registros
FROM products_quotes
UNION ALL
SELECT 
  'model_has_products (quotes)' as tabla,
  COUNT(*) as total_registros
FROM model_has_products
WHERE model_type = 'quotes';

-- NOTA: NO eliminamos products_quotes hasta validar que todo funcione correctamente
-- La tabla se eliminará manualmente después de la validación

