-- Crear tabla act_comerciales_clientes
CREATE TABLE IF NOT EXISTS act_comerciales_clientes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insertar datos iniciales basados en las opciones actuales
INSERT INTO act_comerciales_clientes (tipo) VALUES 
('Persona Natural'),
('Arquitectura y Diseño'),
('Comercial'),
('Hotelero'),
('Inmobiliario'),
('Constructora'),
('Administrativo'),
('Financiero'),
('Gerencia'),
('Logística'),
('Mercadeo'),
('Otros'),
('Producción'),
('Proyectos');
