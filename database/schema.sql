-- Database schema for CRM Sistema

CREATE DATABASE IF NOT EXISTS crm_sistema;
USE crm_sistema;

-- Users table
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  created_by INT,
  updated_by INT,
  job_id INT,
  full_name VARCHAR(255) NOT NULL,
  document VARCHAR(20),
  document_type ENUM('CC', 'CE', 'NIT', 'PASSPORT') DEFAULT 'CC',
  state ENUM('active', 'inactive') DEFAULT 'active',
  mobile VARCHAR(20),
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  has_acces_to_fokuss BOOLEAN DEFAULT FALSE,
  has_acces_to_lumen BOOLEAN DEFAULT FALSE,
  email_verified_at TIMESTAMP NULL,
  remember_token VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL,
  tipo_usuario ENUM('admin', 'user', 'manager') DEFAULT 'user',
  INDEX idx_email (email),
  INDEX idx_document (document),
  INDEX idx_state (state)
);

-- Jobs table
CREATE TABLE jobs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  deleted_at TIMESTAMP NULL,
  created_by INT,
  updated_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_name (name)
);

-- Clients table
CREATE TABLE clients (
  id INT PRIMARY KEY AUTO_INCREMENT,
  actividad_comercial VARCHAR(255),
  ciudad VARCHAR(100),
  naturaleza ENUM('natural', 'juridica') DEFAULT 'natural',
  tipo_documento ENUM('CC', 'CE', 'NIT', 'PASSPORT') DEFAULT 'CC',
  documento VARCHAR(20) UNIQUE NOT NULL,
  digito_verificacion VARCHAR(2),
  primer_nombre VARCHAR(100),
  segundo_nombre VARCHAR(100),
  primer_apellido VARCHAR(100),
  segundo_apellido VARCHAR(100),
  nombre VARCHAR(255) NOT NULL,
  direccion TEXT,
  tipo_tercero ENUM('cliente', 'proveedor', 'empleado') DEFAULT 'cliente',
  centro_costo VARCHAR(50),
  telefono_principal VARCHAR(20),
  telefono_alterno VARCHAR(20),
  email VARCHAR(255),
  email_factura_electronica VARCHAR(255),
  forma_pago ENUM('contado', 'credito') DEFAULT 'contado',
  es_retenedor_fuente BOOLEAN DEFAULT FALSE,
  retencion_fuente DECIMAL(5,2) DEFAULT 0,
  responsabilidad_fiscal VARCHAR(50),
  precio_venta DECIMAL(10,2) DEFAULT 0,
  url VARCHAR(255),
  habeas_data BOOLEAN DEFAULT FALSE,
  iva DECIMAL(5,2) DEFAULT 19,
  origen VARCHAR(100),
  estado ENUM('activo', 'inactivo') DEFAULT 'activo',
  tipo_cliente ENUM('nuevo', 'recurrente', 'vip') DEFAULT 'nuevo',
  cupo_maximo DECIMAL(15,2) DEFAULT 0,
  genero ENUM('M', 'F', 'O') DEFAULT 'M',
  envio_informacion BOOLEAN DEFAULT FALSE,
  estado_civil ENUM('soltero', 'casado', 'union_libre', 'divorciado', 'viudo') DEFAULT 'soltero',
  fecha_nacimiento DATE,
  edad INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL,
  INDEX idx_documento (documento),
  INDEX idx_nombre (nombre),
  INDEX idx_email (email),
  INDEX idx_estado (estado)
);

-- Products table
CREATE TABLE products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  cost DECIMAL(10,2),
  sku VARCHAR(50) UNIQUE,
  category VARCHAR(100),
  stock INT DEFAULT 0,
  min_stock INT DEFAULT 0,
  state ENUM('active', 'inactive') DEFAULT 'active',
  created_by INT,
  updated_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL,
  INDEX idx_name (name),
  INDEX idx_sku (sku),
  INDEX idx_category (category)
);

-- Store Quotes table
CREATE TABLE quotes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  created_by INT,
  updated_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  client_id INT,
  sucursal_id INT,
  contacto_id INT,
  tipo_inmueble_id INT,
  origin_quote VARCHAR(100),
  tipo_envio ENUM('domicilio', 'sucursal') DEFAULT 'domicilio',
  group_name VARCHAR(100),
  unidad_negocio VARCHAR(100),
  centro_costo VARCHAR(50),
  estado ENUM('borrador', 'enviada', 'aprobada', 'rechazada', 'anulada') DEFAULT 'borrador',
  motivo_anulacion TEXT,
  version INT DEFAULT 1,
  fecha_vencimiento DATE,
  forma_pago ENUM('contado', 'credito') DEFAULT 'contado',
  lista_precios VARCHAR(100),
  formato_pdf VARCHAR(100),
  ciudad VARCHAR(100),
  direccion_entrega TEXT,
  nota_despacho TEXT,
  converted_to_order BOOLEAN DEFAULT FALSE,
  tiempo_entrega VARCHAR(100),
  subtotal DECIMAL(15,2) DEFAULT 0,
  flete DECIMAL(10,2) DEFAULT 0,
  descuento DECIMAL(10,2) DEFAULT 0,
  descuento_sugerido DECIMAL(10,2) DEFAULT 0,
  subtotal_con_descuento DECIMAL(15,2) DEFAULT 0,
  descuento_value DECIMAL(10,2) DEFAULT 0,
  iva DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(15,2) DEFAULT 0,
  campaign_id INT,
  INDEX idx_client_id (client_id),
  INDEX idx_estado (estado),
  INDEX idx_created_at (created_at),
  FOREIGN KEY (client_id) REFERENCES clients(id)
);

-- Projects table
CREATE TABLE projects (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nombre VARCHAR(255) NOT NULL,
  cliente_id INT,
  descripcion TEXT,
  fecha_inicio DATE,
  fecha_fin DATE,
  presupuesto DECIMAL(15,2),
  estado ENUM('planificacion', 'en_proceso', 'completado', 'cancelado') DEFAULT 'planificacion',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL,
  INDEX idx_cliente_id (cliente_id),
  INDEX idx_estado (estado),
  FOREIGN KEY (cliente_id) REFERENCES clients(id)
);

-- Specifications table
CREATE TABLE especificaciones (
  id INT PRIMARY KEY AUTO_INCREMENT,
  proyecto_id INT,
  titulo VARCHAR(255) NOT NULL,
  descripcion TEXT,
  archivo_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL,
  INDEX idx_proyecto_id (proyecto_id),
  FOREIGN KEY (proyecto_id) REFERENCES projects(id)
);

-- Project Quotes table
CREATE TABLE cotizaciones_proyecto (
  id INT PRIMARY KEY AUTO_INCREMENT,
  proyecto_id INT,
  numero VARCHAR(50) UNIQUE,
  fecha DATE,
  subtotal DECIMAL(15,2) DEFAULT 0,
  iva DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(15,2) DEFAULT 0,
  estado ENUM('borrador', 'enviada', 'aprobada', 'rechazada') DEFAULT 'borrador',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_proyecto_id (proyecto_id),
  INDEX idx_estado (estado),
  FOREIGN KEY (proyecto_id) REFERENCES projects(id)
);

-- Project Orders table
CREATE TABLE pedidos_proyecto (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cotizacion_id INT,
  numero VARCHAR(50) UNIQUE,
  fecha_pedido DATE,
  fecha_entrega DATE,
  estado ENUM('pendiente', 'en_proceso', 'completado', 'cancelado') DEFAULT 'pendiente',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_cotizacion_id (cotizacion_id),
  INDEX idx_estado (estado),
  FOREIGN KEY (cotizacion_id) REFERENCES cotizaciones_proyecto(id)
);

-- Project Receipts table
CREATE TABLE recibos_caja_proyecto (
  id INT PRIMARY KEY AUTO_INCREMENT,
  pedido_id INT,
  numero VARCHAR(50) UNIQUE,
  fecha DATE,
  monto DECIMAL(15,2),
  metodo_pago ENUM('efectivo', 'tarjeta', 'transferencia', 'cheque') DEFAULT 'efectivo',
  estado ENUM('pendiente', 'pagado', 'anulado') DEFAULT 'pendiente',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_pedido_id (pedido_id),
  INDEX idx_estado (estado),
  FOREIGN KEY (pedido_id) REFERENCES pedidos_proyecto(id)
);

-- PQRs table
CREATE TABLE pqrs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cliente_id INT,
  tipo ENUM('peticion', 'queja', 'reclamo', 'sugerencia') NOT NULL,
  asunto VARCHAR(255) NOT NULL,
  descripcion TEXT,
  estado ENUM('nuevo', 'en_proceso', 'resuelto', 'cerrado') DEFAULT 'nuevo',
  fecha_respuesta TIMESTAMP NULL,
  respuesta TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL,
  INDEX idx_cliente_id (cliente_id),
  INDEX idx_tipo (tipo),
  INDEX idx_estado (estado),
  FOREIGN KEY (cliente_id) REFERENCES clients(id)
);

-- Installations table
CREATE TABLE instalaciones (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cliente_id INT,
  proyecto_id INT,
  fecha_programada DATE,
  tecnico VARCHAR(255),
  estado ENUM('programada', 'en_proceso', 'completada', 'cancelada') DEFAULT 'programada',
  observaciones TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL,
  INDEX idx_cliente_id (cliente_id),
  INDEX idx_proyecto_id (proyecto_id),
  INDEX idx_estado (estado),
  FOREIGN KEY (cliente_id) REFERENCES clients(id),
  FOREIGN KEY (proyecto_id) REFERENCES projects(id)
);

-- Password Reset Tokens table
CREATE TABLE password_reset_tokens (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  token VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_token (token),
  INDEX idx_expires_at (expires_at)
);

-- Insert sample data
INSERT INTO jobs (name, description) VALUES 
('Administrador', 'Administrador del sistema'),
('Vendedor', 'Vendedor de productos'),
('Técnico', 'Técnico de instalaciones'),
('Gerente', 'Gerente de ventas');

-- Insert admin user (password: admin123)
INSERT INTO users (full_name, email, password, document, document_type, state, tipo_usuario, job_id) VALUES 
('Administrador', 'admin@crm.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/HS.iK2O', '12345678', 'CC', 'active', 'admin', 1);

-- Insert sample clients
INSERT INTO clients (nombre, documento, email, telefono_principal, ciudad, estado, tipo_cliente) VALUES 
('Juan Pérez', '12345678', 'juan@email.com', '3001234567', 'Bogotá', 'activo', 'nuevo'),
('María García', '87654321', 'maria@email.com', '3007654321', 'Medellín', 'activo', 'recurrente'),
('Empresa ABC', '900123456', 'info@abc.com', '6012345678', 'Cali', 'activo', 'vip');

-- Insert sample products
INSERT INTO products (name, description, price, cost, sku, category, stock) VALUES 
('Producto A', 'Descripción del producto A', 100000, 80000, 'PROD-001', 'Electrónicos', 50),
('Producto B', 'Descripción del producto B', 150000, 120000, 'PROD-002', 'Muebles', 30),
('Producto C', 'Descripción del producto C', 75000, 60000, 'PROD-003', 'Decoración', 25);
