-- Crear tabla formas_pagos
CREATE TABLE IF NOT EXISTS formas_pagos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    forma_pago VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insertar datos iniciales
INSERT INTO formas_pagos (forma_pago) VALUES 
('CONTADO'),
('30 DÍAS'),
('45 DÍAS'),
('60 DÍAS'),
('90 DÍAS'),
('15 DÍAS'),
('CREDITO');
