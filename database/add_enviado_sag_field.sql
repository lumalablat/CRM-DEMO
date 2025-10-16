-- Agregar campo enviado_sag a la tabla clients
-- Este campo indica si el cliente ha sido enviado exitosamente a SAG

ALTER TABLE clients 
ADD COLUMN enviado_sag TINYINT(1) DEFAULT 0 COMMENT 'Indica si el cliente fue enviado exitosamente a SAG (1=Enviado, 0=No enviado)';

-- Crear índice para mejorar el rendimiento de consultas
CREATE INDEX idx_clients_enviado_sag ON clients(enviado_sag);

-- Actualizar comentario de la tabla si es necesario
ALTER TABLE clients COMMENT = 'Tabla de clientes con integración SAG';












