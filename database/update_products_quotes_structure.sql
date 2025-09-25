-- Migración para actualizar la estructura de products_quotes
-- 1. Agregar campo parent_id para relaciones padre-hijo
-- 2. Renombrar product_description a notes

-- Paso 1: Agregar el campo parent_id
ALTER TABLE products_quotes 
ADD COLUMN parent_id INT NULL AFTER id,
ADD INDEX idx_parent_id (parent_id);

-- Paso 2: Agregar foreign key constraint para parent_id
ALTER TABLE products_quotes 
ADD CONSTRAINT fk_products_quotes_parent 
FOREIGN KEY (parent_id) REFERENCES products_quotes(id) 
ON DELETE CASCADE ON UPDATE CASCADE;

-- Paso 3: Renombrar product_description a notes
ALTER TABLE products_quotes 
CHANGE COLUMN product_description notes TEXT NULL;

-- Paso 4: Agregar comentarios para documentar la estructura
ALTER TABLE products_quotes 
MODIFY COLUMN parent_id INT NULL COMMENT 'ID del producto padre. NULL para productos principales, valor para componentes/hijos';

ALTER TABLE products_quotes 
MODIFY COLUMN notes TEXT NULL COMMENT 'Notas o descripción adicional del producto';
