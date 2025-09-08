-- Crear tabla actividades_comerciales
CREATE TABLE IF NOT EXISTS actividades_comerciales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    actividad VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insertar datos iniciales
INSERT INTO actividades_comerciales (actividad) VALUES 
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
