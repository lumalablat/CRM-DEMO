-- Script para actualizar la tabla quotes para usar tipo_inmueble_id como foreign key
-- Base de datos: luma_demo

-- Primero, agregar la nueva columna tipo_inmueble_id
ALTER TABLE quotes ADD COLUMN tipo_inmueble_id INT AFTER tipo_inmueble;

-- Crear índice para la nueva columna
CREATE INDEX idx_quotes_tipo_inmueble_id ON quotes(tipo_inmueble_id);

-- Migrar datos existentes: mapear los valores de tipo_inmueble a los IDs correspondientes
UPDATE quotes q 
SET tipo_inmueble_id = (
    SELECT tp.id 
    FROM types_property tp 
    WHERE tp.tipo_inmueble = q.tipo_inmueble 
    LIMIT 1
)
WHERE q.tipo_inmueble IS NOT NULL AND q.tipo_inmueble != '';

-- Agregar la foreign key constraint
ALTER TABLE quotes 
ADD CONSTRAINT fk_quotes_tipo_inmueble 
FOREIGN KEY (tipo_inmueble_id) REFERENCES types_property(id) ON DELETE SET NULL;

-- Verificar la migración
SELECT 
    'Migración completada' as status,
    COUNT(*) as total_quotes,
    COUNT(tipo_inmueble_id) as quotes_with_tipo_inmueble_id,
    COUNT(tipo_inmueble) as quotes_with_tipo_inmueble_old
FROM quotes;

-- Mostrar algunos ejemplos de la migración
SELECT 
    id,
    tipo_inmueble as tipo_old,
    tipo_inmueble_id,
    (SELECT tipo_inmueble FROM types_property WHERE id = quotes.tipo_inmueble_id) as tipo_new
FROM quotes 
WHERE tipo_inmueble_id IS NOT NULL 
LIMIT 10;

