-- Script para crear la tabla types_property con id como clave primaria autoincremental
-- Base de datos: luma_demo

-- Crear tabla types_property
CREATE TABLE IF NOT EXISTS types_property (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo_inmueble VARCHAR(100) NOT NULL UNIQUE,
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insertar tipos de inmueble por defecto
INSERT IGNORE INTO types_property (id, tipo_inmueble, descripcion) VALUES
(1, 'Casa', 'Vivienda unifamiliar'),
(2, 'Apartamento', 'Vivienda en edificio multifamiliar'),
(3, 'Local Comercial', 'Espacio comercial para negocios'),
(4, 'Oficina', 'Espacio de trabajo corporativo'),
(5, 'Bodega', 'Almacén o depósito'),
(6, 'Terreno', 'Lote o terreno sin construcción'),
(7, 'Casa Campestre', 'Vivienda en zona rural'),
(8, 'Edificio', 'Construcción de múltiples pisos'),
(9, 'Consultorio', 'Espacio para consultas médicas'),
(10, 'Restaurante', 'Local para servicio de alimentos');

-- Verificar que la tabla se creó correctamente
SELECT 'Tabla types_property creada exitosamente' as status;
SELECT COUNT(*) as types_property_count FROM types_property;
SELECT * FROM types_property ORDER BY tipo_inmueble;

