-- Tabla de pedidos de tienda
CREATE TABLE IF NOT EXISTS orders_store (
  id INT PRIMARY KEY AUTO_INCREMENT,
  quote_id INT NOT NULL,
  client_id INT NOT NULL,
  created_by INT,
  updated_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Información del pedido
  fecha_pedido DATE,
  fecha_entrega_estimada DATE,
  fecha_entrega_real DATE,
  
  -- Información de entrega (copiada de la cotización)
  tipo_inmueble_id INT,
  unidad_negocio VARCHAR(100),
  centro_costo VARCHAR(50),
  forma_pago INT,
  tiempo_entrega INT,
  direccion_entrega TEXT,
  ciudad VARCHAR(100),
  nota_despacho TEXT,
  
  -- Valores financieros (copiados de la cotización)
  subtotal DECIMAL(15,2) DEFAULT 0,
  flete DECIMAL(10,2) DEFAULT 0,
  descuento DECIMAL(10,2) DEFAULT 0,
  descuento_value DECIMAL(10,2) DEFAULT 0,
  subtotal_con_descuento DECIMAL(15,2) DEFAULT 0,
  iva DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(15,2) DEFAULT 0,
  
  -- Estado del pedido
  estado ENUM('pendiente', 'en_proceso', 'listo_para_envio', 'enviado', 'entregado', 'cancelado') DEFAULT 'pendiente',
  motivo_cancelacion TEXT,
  
  -- Tracking
  numero_guia VARCHAR(100),
  transportadora VARCHAR(100),
  
  INDEX idx_quote_id (quote_id),
  INDEX idx_client_id (client_id),
  INDEX idx_estado (estado),
  INDEX idx_fecha_pedido (fecha_pedido),
  FOREIGN KEY (quote_id) REFERENCES quotes(id),
  FOREIGN KEY (client_id) REFERENCES clients(id)
);

-- Tabla de productos del pedido (copia de products_quotes)
CREATE TABLE IF NOT EXISTS products_orders_store (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  parent_id INT NULL,
  product_code VARCHAR(100),
  product_name VARCHAR(255),
  notes TEXT,
  quantity DECIMAL(10,2),
  unit_price DECIMAL(15,2),
  total_price DECIMAL(15,2),
  descuento DECIMAL(5,3) DEFAULT 0,
  created_by INT,
  updated_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_order_id (order_id),
  INDEX idx_parent_id (parent_id),
  FOREIGN KEY (order_id) REFERENCES orders_store(id) ON DELETE CASCADE
);
