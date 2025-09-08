-- Crear tabla para logs de integración SAG
CREATE TABLE IF NOT EXISTS sag_integration_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user_id INT NOT NULL,
    user_name VARCHAR(100) NOT NULL,
    user_email VARCHAR(150) NOT NULL,
    operation_type ENUM('crear_cliente', 'editar_cliente') NOT NULL,
    client_id INT NOT NULL,
    client_name VARCHAR(200) NOT NULL,
    sag_status ENUM('exitoso', 'fallido', 'pendiente') DEFAULT 'pendiente',
    sag_message TEXT,
    response_time_ms INT,
    json_file_path VARCHAR(500),
    user_ip VARCHAR(45),
    request_xml LONGTEXT,
    response_xml LONGTEXT,
    error_details TEXT,
    retry_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Índices para mejorar rendimiento
    INDEX idx_timestamp (timestamp),
    INDEX idx_user_id (user_id),
    INDEX idx_client_id (client_id),
    INDEX idx_sag_status (sag_status),
    INDEX idx_operation_type (operation_type),
    
    -- Relaciones
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);
