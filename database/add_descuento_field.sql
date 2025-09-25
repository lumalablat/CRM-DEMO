-- Agregar campo descuento a la tabla products_quotes
ALTER TABLE products_quotes 
ADD COLUMN descuento DECIMAL(10,2) DEFAULT 0.00 AFTER total_price;

