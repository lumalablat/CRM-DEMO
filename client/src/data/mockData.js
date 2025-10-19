// Sistema de datos mock para el CRM Demo
// Genera datos realistas para demostrar todas las funcionalidades

import { generateId, randomFromArray, randomBetween, randomDate, formatDate } from '../utils/mockUtils.js';

// ============================================
// DATOS MOCK PARA CLIENTES
// ============================================

export const mockClients = [
  {
    id: 1,
    full_name: 'María Elena Rodríguez',
    email: 'maria.rodriguez@empresa.com',
    phone: '3001234567',
    document: '12345678',
    document_type: 'CC',
    city: 'Bogotá',
    state: 'active',
    nature: 'persona',
    created_at: '2024-01-15T10:30:00Z',
    updated_at: '2024-01-15T10:30:00Z'
  },
  {
    id: 2,
    full_name: 'Carlos Alberto Mendoza',
    email: 'carlos.mendoza@correo.com',
    phone: '3109876543',
    document: '87654321',
    document_type: 'CC',
    city: 'Medellín',
    state: 'active',
    nature: 'persona',
    created_at: '2024-01-20T14:15:00Z',
    updated_at: '2024-03-10T09:45:00Z'
  },
  {
    id: 3,
    full_name: 'Constructora Los Andes S.A.S.',
    email: 'contacto@constructoralosandes.com',
    phone: '6012345678',
    document: '900123456-1',
    document_type: 'NIT',
    city: 'Cali',
    state: 'active',
    nature: 'empresa',
    created_at: '2024-02-05T11:20:00Z',
    updated_at: '2024-02-28T16:30:00Z'
  },
  {
    id: 4,
    full_name: 'Ana Lucía Vásquez',
    email: 'ana.vasquez@gmail.com',
    phone: '3156789012',
    document: '11223344',
    document_type: 'CC',
    city: 'Barranquilla',
    state: 'active',
    nature: 'persona',
    created_at: '2024-02-12T08:45:00Z',
    updated_at: '2024-03-15T13:20:00Z'
  },
  {
    id: 5,
    full_name: 'Inversiones del Caribe Ltda.',
    email: 'info@inversionescaribe.co',
    phone: '6059876543',
    document: '900987654-2',
    document_type: 'NIT',
    city: 'Cartagena',
    state: 'active',
    nature: 'empresa',
    created_at: '2024-02-18T15:10:00Z',
    updated_at: '2024-03-20T10:15:00Z'
  },
  {
    id: 6,
    full_name: 'Roberto Fernando Silva',
    email: 'roberto.silva@hotmail.com',
    phone: '3201234567',
    document: '55667788',
    document_type: 'CC',
    city: 'Bucaramanga',
    state: 'active',
    nature: 'persona',
    created_at: '2024-02-25T12:30:00Z',
    updated_at: '2024-03-08T14:45:00Z'
  },
  {
    id: 7,
    full_name: 'Diseños Arquitectónicos S.A.',
    email: 'ventas@disenosarquitectonicos.com',
    phone: '6041234567',
    document: '900456789-3',
    document_type: 'NIT',
    city: 'Pereira',
    state: 'active',
    nature: 'empresa',
    created_at: '2024-03-01T09:15:00Z',
    updated_at: '2024-03-22T11:30:00Z'
  },
  {
    id: 8,
    full_name: 'Laura Patricia Jiménez',
    email: 'laura.jimenez@yahoo.com',
    phone: '3123456789',
    document: '99887766',
    document_type: 'CC',
    city: 'Manizales',
    state: 'active',
    nature: 'persona',
    created_at: '2024-03-05T16:20:00Z',
    updated_at: '2024-03-18T08:50:00Z'
  },
  {
    id: 9,
    full_name: 'Desarrollos Urbanos del Sur S.A.S.',
    email: 'comercial@desarrollosurbanos.com',
    phone: '6028765432',
    document: '900789012-4',
    document_type: 'NIT',
    city: 'Neiva',
    state: 'active',
    nature: 'empresa',
    created_at: '2024-03-10T13:45:00Z',
    updated_at: '2024-03-25T15:20:00Z'
  },
  {
    id: 10,
    full_name: 'Diego Armando Peña',
    email: 'diego.pena@outlook.com',
    phone: '3187654321',
    document: '11223355',
    document_type: 'CC',
    city: 'Villavicencio',
    state: 'active',
    nature: 'persona',
    created_at: '2024-03-12T10:30:00Z',
    updated_at: '2024-03-28T12:15:00Z'
  },
  {
    id: 11,
    full_name: 'Muebles y Decoraciones El Hogar',
    email: 'ventas@elhogar.com.co',
    phone: '6076543210',
    document: '900321098-5',
    document_type: 'NIT',
    city: 'Armenia',
    state: 'active',
    nature: 'empresa',
    created_at: '2024-03-15T14:20:00Z',
    updated_at: '2024-03-30T09:40:00Z'
  },
  {
    id: 12,
    full_name: 'Sandra Milena Torres',
    email: 'sandra.torres@gmail.com',
    phone: '3145678901',
    document: '44332211',
    document_type: 'CC',
    city: 'Ibagué',
    state: 'active',
    nature: 'persona',
    created_at: '2024-03-18T11:15:00Z',
    updated_at: '2024-04-02T16:25:00Z'
  },
  {
    id: 13,
    full_name: 'Constructora Horizonte S.A.',
    email: 'info@horizonteconstructora.com',
    phone: '6087654321',
    document: '900654321-6',
    document_type: 'NIT',
    city: 'Santa Marta',
    state: 'active',
    nature: 'empresa',
    created_at: '2024-03-20T08:45:00Z',
    updated_at: '2024-04-05T13:10:00Z'
  },
  {
    id: 14,
    full_name: 'Jorge Luis Herrera',
    email: 'jorge.herrera@correo.com',
    phone: '3223456789',
    document: '66778899',
    document_type: 'CC',
    city: 'Valledupar',
    state: 'active',
    nature: 'persona',
    created_at: '2024-03-22T15:30:00Z',
    updated_at: '2024-04-08T10:55:00Z'
  },
  {
    id: 15,
    full_name: 'Inmobiliaria Los Pinos Ltda.',
    email: 'contacto@inmobiliarialospinos.co',
    phone: '6054321098',
    document: '900987123-7',
    document_type: 'NIT',
    city: 'Tunja',
    state: 'active',
    nature: 'empresa',
    created_at: '2024-03-25T12:00:00Z',
    updated_at: '2024-04-10T14:30:00Z'
  }
];

// ============================================
// DATOS MOCK PARA COTIZACIONES TIENDA
// ============================================

export const mockQuotes = [
  {
    id: 1,
    client_id: 1,
    client_name: 'María Elena Rodríguez',
    client_email: 'maria.rodriguez@empresa.com',
    consecutivo: 'COT-2024-001',
    fecha_cotizacion: '2024-03-01',
    fecha_vencimiento: '2024-03-31',
    estado: 'abierta',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Juan Carlos Pérez',
    total: 2500000,
    descuento: 125000,
    subtotal: 2375000,
    created_at: '2024-03-01T10:30:00Z',
    updated_at: '2024-03-01T10:30:00Z'
  },
  {
    id: 2,
    client_id: 2,
    client_name: 'Carlos Alberto Mendoza',
    client_email: 'carlos.mendoza@correo.com',
    consecutivo: 'COT-2024-002',
    fecha_cotizacion: '2024-03-05',
    fecha_vencimiento: '2024-04-04',
    estado: 'enviada',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'María González',
    total: 1800000,
    descuento: 90000,
    subtotal: 1710000,
    created_at: '2024-03-05T14:15:00Z',
    updated_at: '2024-03-06T09:20:00Z'
  },
  {
    id: 3,
    client_id: 3,
    client_name: 'Constructora Los Andes S.A.S.',
    client_email: 'contacto@constructoralosandes.com',
    consecutivo: 'COT-2024-003',
    fecha_cotizacion: '2024-03-08',
    fecha_vencimiento: '2024-04-07',
    estado: 'convertida',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Pedro López',
    total: 8500000,
    descuento: 425000,
    subtotal: 8075000,
    created_at: '2024-03-08T11:20:00Z',
    updated_at: '2024-03-15T16:45:00Z'
  },
  {
    id: 4,
    client_id: 4,
    client_name: 'Ana Lucía Vásquez',
    client_email: 'ana.vasquez@gmail.com',
    consecutivo: 'COT-2024-004',
    fecha_cotizacion: '2024-03-12',
    fecha_vencimiento: '2024-04-11',
    estado: 'abierta',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Luis Fernando García',
    total: 3200000,
    descuento: 160000,
    subtotal: 3040000,
    created_at: '2024-03-12T08:45:00Z',
    updated_at: '2024-03-12T08:45:00Z'
  },
  {
    id: 5,
    client_id: 5,
    client_name: 'Inversiones del Caribe Ltda.',
    client_email: 'info@inversionescaribe.co',
    consecutivo: 'COT-2024-005',
    fecha_cotizacion: '2024-03-15',
    fecha_vencimiento: '2024-04-14',
    estado: 'enviada',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Carmen Rodriguez',
    total: 6200000,
    descuento: 310000,
    subtotal: 5890000,
    created_at: '2024-03-15T15:10:00Z',
    updated_at: '2024-03-18T11:30:00Z'
  },
  {
    id: 6,
    client_id: 6,
    client_name: 'Roberto Fernando Silva',
    client_email: 'roberto.silva@hotmail.com',
    consecutivo: 'COT-2024-006',
    fecha_cotizacion: '2024-03-18',
    fecha_vencimiento: '2024-04-17',
    estado: 'vencida',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Ana María Ruiz',
    total: 1450000,
    descuento: 72500,
    subtotal: 1377500,
    created_at: '2024-03-18T12:30:00Z',
    updated_at: '2024-04-20T10:15:00Z'
  },
  {
    id: 7,
    client_id: 7,
    client_name: 'Diseños Arquitectónicos S.A.',
    client_email: 'ventas@disenosarquitectonicos.com',
    consecutivo: 'COT-2024-007',
    fecha_cotizacion: '2024-03-20',
    fecha_vencimiento: '2024-04-19',
    estado: 'convertida',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Carlos Eduardo Martínez',
    total: 9800000,
    descuento: 490000,
    subtotal: 9310000,
    created_at: '2024-03-20T09:15:00Z',
    updated_at: '2024-03-28T14:20:00Z'
  },
  {
    id: 8,
    client_id: 8,
    client_name: 'Laura Patricia Jiménez',
    client_email: 'laura.jimenez@yahoo.com',
    consecutivo: 'COT-2024-008',
    fecha_cotizacion: '2024-03-22',
    fecha_vencimiento: '2024-04-21',
    estado: 'abierta',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Patricia López',
    total: 2750000,
    descuento: 137500,
    subtotal: 2612500,
    created_at: '2024-03-22T16:20:00Z',
    updated_at: '2024-03-22T16:20:00Z'
  },
  {
    id: 9,
    client_id: 9,
    client_name: 'Desarrollos Urbanos del Sur S.A.S.',
    client_email: 'comercial@desarrollosurbanos.com',
    consecutivo: 'COT-2024-009',
    fecha_cotizacion: '2024-03-25',
    fecha_vencimiento: '2024-04-24',
    estado: 'enviada',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Roberto Silva',
    total: 7200000,
    descuento: 360000,
    subtotal: 6840000,
    created_at: '2024-03-25T13:45:00Z',
    updated_at: '2024-03-30T09:15:00Z'
  },
  {
    id: 10,
    client_id: 10,
    client_name: 'Diego Armando Peña',
    client_email: 'diego.pena@outlook.com',
    consecutivo: 'COT-2024-010',
    fecha_cotizacion: '2024-03-28',
    fecha_vencimiento: '2024-04-27',
    estado: 'convertida',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Sandra Milena Torres',
    total: 4100000,
    descuento: 205000,
    subtotal: 3895000,
    created_at: '2024-03-28T10:30:00Z',
    updated_at: '2024-04-05T15:45:00Z'
  },
  {
    id: 11,
    client_id: 11,
    client_name: 'Muebles y Decoraciones El Hogar',
    client_email: 'ventas@elhogar.com.co',
    consecutivo: 'COT-2024-011',
    fecha_cotizacion: '2024-04-01',
    fecha_vencimiento: '2024-04-30',
    estado: 'enviada',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Luis Fernando García',
    total: 5200000,
    descuento: 260000,
    subtotal: 4940000,
    created_at: '2024-04-01T11:20:00Z',
    updated_at: '2024-04-02T14:15:00Z'
  },
  {
    id: 12,
    client_id: 12,
    client_name: 'Sandra Milena Torres',
    client_email: 'sandra.torres@gmail.com',
    consecutivo: 'COT-2024-012',
    fecha_cotizacion: '2024-04-03',
    fecha_vencimiento: '2024-05-02',
    estado: 'abierta',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Ana María Ruiz',
    total: 3200000,
    descuento: 160000,
    subtotal: 3040000,
    created_at: '2024-04-03T09:45:00Z',
    updated_at: '2024-04-03T09:45:00Z'
  },
  {
    id: 13,
    client_id: 13,
    client_name: 'Constructora Horizonte S.A.',
    client_email: 'info@horizonteconstructora.com',
    consecutivo: 'COT-2024-013',
    fecha_cotizacion: '2024-04-05',
    fecha_vencimiento: '2024-05-04',
    estado: 'convertida',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Carlos Eduardo Martínez',
    total: 12000000,
    descuento: 600000,
    subtotal: 11400000,
    created_at: '2024-04-05T13:30:00Z',
    updated_at: '2024-04-12T10:20:00Z'
  },
  {
    id: 14,
    client_id: 14,
    client_name: 'Jorge Luis Herrera',
    client_email: 'jorge.herrera@correo.com',
    consecutivo: 'COT-2024-014',
    fecha_cotizacion: '2024-04-08',
    fecha_vencimiento: '2024-05-07',
    estado: 'enviada',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Pedro López',
    total: 2800000,
    descuento: 140000,
    subtotal: 2660000,
    created_at: '2024-04-08T15:15:00Z',
    updated_at: '2024-04-10T09:30:00Z'
  },
  {
    id: 15,
    client_id: 15,
    client_name: 'Inmobiliaria Los Pinos Ltda.',
    client_email: 'contacto@inmobiliarialospinos.co',
    consecutivo: 'COT-2024-015',
    fecha_cotizacion: '2024-04-10',
    fecha_vencimiento: '2024-05-09',
    estado: 'abierta',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Patricia López',
    total: 4500000,
    descuento: 225000,
    subtotal: 4275000,
    created_at: '2024-04-10T12:45:00Z',
    updated_at: '2024-04-10T12:45:00Z'
  }
];

// ============================================
// DATOS MOCK PARA PEDIDOS TIENDA
// ============================================

export const mockOrders = [
  {
    id: 1,
    client_id: 3,
    client_name: 'Constructora Los Andes S.A.S.',
    client_email: 'contacto@constructoralosandes.com',
    consecutivo: 'PED-2024-001',
    fecha_pedido: '2024-03-15',
    fecha_entrega: '2024-04-15',
    estado: 'pendiente',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Pedro López',
    total: 8500000,
    descuento: 425000,
    subtotal: 8075000,
    quote_id: 3,
    created_at: '2024-03-15T16:45:00Z',
    updated_at: '2024-03-15T16:45:00Z'
  },
  {
    id: 2,
    client_id: 7,
    client_name: 'Diseños Arquitectónicos S.A.',
    client_email: 'ventas@disenosarquitectonicos.com',
    consecutivo: 'PED-2024-002',
    fecha_pedido: '2024-03-28',
    fecha_entrega: '2024-04-28',
    estado: 'en_progreso',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Carlos Eduardo Martínez',
    total: 9800000,
    descuento: 490000,
    subtotal: 9310000,
    quote_id: 7,
    created_at: '2024-03-28T14:20:00Z',
    updated_at: '2024-04-10T11:30:00Z'
  },
  {
    id: 3,
    client_id: 10,
    client_name: 'Diego Armando Peña',
    client_email: 'diego.pena@outlook.com',
    consecutivo: 'PED-2024-003',
    fecha_pedido: '2024-04-05',
    fecha_entrega: '2024-05-05',
    estado: 'entregado',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Sandra Milena Torres',
    total: 4100000,
    descuento: 205000,
    subtotal: 3895000,
    quote_id: 10,
    created_at: '2024-04-05T15:45:00Z',
    updated_at: '2024-04-25T14:20:00Z'
  },
  {
    id: 4,
    client_id: 2,
    client_name: 'Carlos Alberto Mendoza',
    client_email: 'carlos.mendoza@correo.com',
    consecutivo: 'PED-2024-004',
    fecha_pedido: '2024-04-08',
    fecha_entrega: '2024-05-08',
    estado: 'pendiente',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'María González',
    total: 1800000,
    descuento: 90000,
    subtotal: 1710000,
    quote_id: null,
    created_at: '2024-04-08T10:15:00Z',
    updated_at: '2024-04-08T10:15:00Z'
  },
  {
    id: 5,
    client_id: 5,
    client_name: 'Inversiones del Caribe Ltda.',
    client_email: 'info@inversionescaribe.co',
    consecutivo: 'PED-2024-005',
    fecha_pedido: '2024-04-12',
    fecha_entrega: '2024-05-12',
    estado: 'en_progreso',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Carmen Rodriguez',
    total: 6200000,
    descuento: 310000,
    subtotal: 5890000,
    quote_id: null,
    created_at: '2024-04-12T14:30:00Z',
    updated_at: '2024-04-20T09:45:00Z'
  },
  {
    id: 6,
    client_id: 13,
    client_name: 'Constructora Horizonte S.A.',
    client_email: 'info@horizonteconstructora.com',
    consecutivo: 'PED-2024-006',
    fecha_pedido: '2024-04-15',
    fecha_entrega: '2024-05-15',
    estado: 'pendiente',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Carlos Eduardo Martínez',
    total: 12000000,
    descuento: 600000,
    subtotal: 11400000,
    quote_id: 13,
    created_at: '2024-04-15T11:15:00Z',
    updated_at: '2024-04-15T11:15:00Z'
  },
  {
    id: 7,
    client_id: 11,
    client_name: 'Muebles y Decoraciones El Hogar',
    client_email: 'ventas@elhogar.com.co',
    consecutivo: 'PED-2024-007',
    fecha_pedido: '2024-04-18',
    fecha_entrega: '2024-05-18',
    estado: 'entregado',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Luis Fernando García',
    total: 5200000,
    descuento: 260000,
    subtotal: 4940000,
    quote_id: 11,
    created_at: '2024-04-18T14:45:00Z',
    updated_at: '2024-05-10T10:30:00Z'
  },
  {
    id: 8,
    client_id: 1,
    client_name: 'María Elena Rodríguez',
    client_email: 'maria.rodriguez@empresa.com',
    consecutivo: 'PED-2024-008',
    fecha_pedido: '2024-04-20',
    fecha_entrega: '2024-05-20',
    estado: 'en_progreso',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Juan Carlos Pérez',
    total: 2500000,
    descuento: 125000,
    subtotal: 2375000,
    quote_id: 1,
    created_at: '2024-04-20T09:20:00Z',
    updated_at: '2024-04-25T16:15:00Z'
  },
  {
    id: 9,
    client_id: 14,
    client_name: 'Jorge Luis Herrera',
    client_email: 'jorge.herrera@correo.com',
    consecutivo: 'PED-2024-009',
    fecha_pedido: '2024-04-22',
    fecha_entrega: '2024-05-22',
    estado: 'pendiente',
    unidad_negocio: 'Tienda',
    asesor_asignado: 'Pedro López',
    total: 2800000,
    descuento: 140000,
    subtotal: 2660000,
    quote_id: 14,
    created_at: '2024-04-22T13:30:00Z',
    updated_at: '2024-04-22T13:30:00Z'
  }
];

// ============================================
// DATOS MOCK PARA RECIBOS DE CAJA TIENDA
// ============================================

export const mockReceipts = [
  {
    id: 1,
    order_id: 3,
    cliente_nombre: 'Diego Armando Peña',
    cliente_email: 'diego.pena@outlook.com',
    consecutivo: 'REC-2024-001',
    tipo_transaccion: 'Pago Parcial',
    entidad_origen: 'Bancolombia',
    nro_transaccion: 'TXN-' + Math.random().toString(36).substr(2, 8).toUpperCase(),
    valor: 2000000,
    observaciones: 'Pago parcial del pedido',
    fecha_creacion: '2024-04-15T10:30:00Z',
    created_at: '2024-04-15T10:30:00Z'
  },
  {
    id: 2,
    order_id: 3,
    cliente_nombre: 'Diego Armando Peña',
    cliente_email: 'diego.pena@outlook.com',
    consecutivo: 'REC-2024-002',
    tipo_transaccion: 'Pago Saldo',
    entidad_origen: 'BBVA',
    nro_transaccion: 'TXN-' + Math.random().toString(36).substr(2, 8).toUpperCase(),
    valor: 1895000,
    observaciones: 'Pago del saldo restante',
    fecha_creacion: '2024-04-25T14:20:00Z',
    created_at: '2024-04-25T14:20:00Z'
  },
  {
    id: 3,
    order_id: 1,
    cliente_nombre: 'Constructora Los Andes S.A.S.',
    cliente_email: 'contacto@constructoralosandes.com',
    consecutivo: 'REC-2024-003',
    tipo_transaccion: 'Anticipo',
    entidad_origen: 'Davivienda',
    nro_transaccion: 'TXN-' + Math.random().toString(36).substr(2, 8).toUpperCase(),
    valor: 4000000,
    observaciones: 'Anticipo del 50% del pedido',
    fecha_creacion: '2024-03-20T09:15:00Z',
    created_at: '2024-03-20T09:15:00Z'
  },
  {
    id: 4,
    order_id: 2,
    cliente_nombre: 'Diseños Arquitectónicos S.A.',
    cliente_email: 'ventas@disenosarquitectonicos.com',
    consecutivo: 'REC-2024-004',
    tipo_transaccion: 'Pago Parcial',
    entidad_origen: 'Scotiabank',
    nro_transaccion: 'TXN-' + Math.random().toString(36).substr(2, 8).toUpperCase(),
    valor: 5000000,
    observaciones: 'Primer pago del pedido',
    fecha_creacion: '2024-04-01T11:45:00Z',
    created_at: '2024-04-01T11:45:00Z'
  },
  {
    id: 5,
    order_id: 4,
    cliente_nombre: 'Carlos Alberto Mendoza',
    cliente_email: 'carlos.mendoza@correo.com',
    consecutivo: 'REC-2024-005',
    tipo_transaccion: 'Pago Total',
    entidad_origen: 'Colpatria',
    nro_transaccion: 'TXN-' + Math.random().toString(36).substr(2, 8).toUpperCase(),
    valor: 1710000,
    observaciones: 'Pago completo del pedido',
    fecha_creacion: '2024-04-10T16:30:00Z',
    created_at: '2024-04-10T16:30:00Z'
  },
  {
    id: 6,
    order_id: 6,
    cliente_nombre: 'Constructora Horizonte S.A.',
    cliente_email: 'info@horizonteconstructora.com',
    consecutivo: 'REC-2024-006',
    tipo_transaccion: 'Anticipo',
    entidad_origen: 'Bancolombia',
    nro_transaccion: 'TXN-' + Math.random().toString(36).substr(2, 8).toUpperCase(),
    valor: 3600000,
    observaciones: 'Anticipo del 30% del pedido',
    fecha_creacion: '2024-04-18T10:15:00Z',
    created_at: '2024-04-18T10:15:00Z'
  },
  {
    id: 7,
    order_id: 7,
    cliente_nombre: 'Muebles y Decoraciones El Hogar',
    cliente_email: 'ventas@elhogar.com.co',
    consecutivo: 'REC-2024-007',
    tipo_transaccion: 'Pago Total',
    entidad_origen: 'BBVA',
    nro_transaccion: 'TXN-' + Math.random().toString(36).substr(2, 8).toUpperCase(),
    valor: 4940000,
    observaciones: 'Pago completo del pedido',
    fecha_creacion: '2024-05-05T14:20:00Z',
    created_at: '2024-05-05T14:20:00Z'
  },
  {
    id: 8,
    order_id: 8,
    cliente_nombre: 'María Elena Rodríguez',
    cliente_email: 'maria.rodriguez@empresa.com',
    consecutivo: 'REC-2024-008',
    tipo_transaccion: 'Pago Parcial',
    entidad_origen: 'Davivienda',
    nro_transaccion: 'TXN-' + Math.random().toString(36).substr(2, 8).toUpperCase(),
    valor: 1200000,
    observaciones: 'Primer pago del 50%',
    fecha_creacion: '2024-04-25T11:30:00Z',
    created_at: '2024-04-25T11:30:00Z'
  },
  {
    id: 9,
    order_id: 5,
    cliente_nombre: 'Inversiones del Caribe Ltda.',
    cliente_email: 'info@inversionescaribe.co',
    consecutivo: 'REC-2024-009',
    tipo_transaccion: 'Pago Parcial',
    entidad_origen: 'Efectivo',
    nro_transaccion: 'CASH-' + Math.random().toString(36).substr(2, 8).toUpperCase(),
    valor: 2000000,
    observaciones: 'Pago en efectivo en tienda',
    fecha_creacion: '2024-04-22T16:45:00Z',
    created_at: '2024-04-22T16:45:00Z'
  }
];

// ============================================
// DATOS MOCK PARA OPCIONES/MAESTROS
// ============================================

export const mockMasterData = {
  tiposReferidos: [
    { id: 1, nombre: 'Referido Web' },
    { id: 2, nombre: 'Referido Redes Sociales' },
    { id: 3, nombre: 'Referido Cliente' },
    { id: 4, nombre: 'Referido Empresa' }
  ],
  
  referidos: [
    { id: 1, nombre: 'Facebook Ads', tipo_referidos_id: 2 },
    { id: 2, nombre: 'Google Ads', tipo_referidos_id: 1 },
    { id: 3, nombre: 'María Elena Rodríguez', tipo_referidos_id: 3 },
    { id: 4, nombre: 'Instagram', tipo_referidos_id: 2 },
    { id: 5, nombre: 'Constructora Los Andes', tipo_referidos_id: 4 }
  ],
  
  centrosCosto: [
    { id: 1, nombre: 'Centro Costo Norte' },
    { id: 2, nombre: 'Centro Costo Sur' },
    { id: 3, nombre: 'Centro Costo Este' },
    { id: 4, nombre: 'Centro Costo Oeste' }
  ],
  
  formasPago: [
    { id: 1, nombre: 'Contado' },
    { id: 2, nombre: '30 días' },
    { id: 3, nombre: '60 días' },
    { id: 4, nombre: '90 días' }
  ],
  
  ciudades: [
    { id: 1, nombre: 'Bogotá D.C.' },
    { id: 2, nombre: 'Medellín' },
    { id: 3, nombre: 'Cali' },
    { id: 4, nombre: 'Barranquilla' },
    { id: 5, nombre: 'Cartagena' },
    { id: 6, nombre: 'Bucaramanga' },
    { id: 7, nombre: 'Pereira' },
    { id: 8, nombre: 'Manizales' },
    { id: 9, nombre: 'Neiva' },
    { id: 10, nombre: 'Villavicencio' }
  ],
  
  tiposInmueble: [
    { id: 1, nombre: 'Casa' },
    { id: 2, nombre: 'Apartamento' },
    { id: 3, nombre: 'Local Comercial' },
    { id: 4, nombre: 'Oficina' },
    { id: 5, nombre: 'Bodega' }
  ],
  
  tiposTransaccion: [
    { id: 1, nombre: 'Anticipo' },
    { id: 2, nombre: 'Pago Parcial' },
    { id: 3, nombre: 'Pago Total' },
    { id: 4, nombre: 'Pago Saldo' }
  ],
  
  entidadesOrigen: [
    { id: 1, nombre: 'Bancolombia' },
    { id: 2, nombre: 'BBVA' },
    { id: 3, nombre: 'Davivienda' },
    { id: 4, nombre: 'Scotiabank' },
    { id: 5, nombre: 'Colpatria' },
    { id: 6, nombre: 'Efectivo' },
    { id: 7, nombre: 'Cheque' }
  ]
};

// ============================================
// FUNCIONES DE UTILIDAD
// ============================================

export const getMockData = () => ({
  clients: mockClients,
  quotes: mockQuotes,
  orders: mockOrders,
  receipts: mockReceipts,
  masterData: mockMasterData
});

export const getClientStats = () => ({
  total: mockClients.length,
  activos: mockClients.filter(c => c.state === 'active').length,
  empresas: mockClients.filter(c => c.nature === 'empresa').length,
  personas: mockClients.filter(c => c.nature === 'persona').length
});

export const getQuoteStats = () => ({
  total: mockQuotes.length,
  abiertas: mockQuotes.filter(q => q.estado === 'abierta').length,
  enviadas: mockQuotes.filter(q => q.estado === 'enviada').length,
  convertidas: mockQuotes.filter(q => q.estado === 'convertida').length,
  vencidas: mockQuotes.filter(q => q.estado === 'vencida').length
});

export const getOrderStats = () => ({
  total: mockOrders.length,
  pendientes: mockOrders.filter(o => o.estado === 'pendiente').length,
  en_progreso: mockOrders.filter(o => o.estado === 'en_progreso').length,
  entregados: mockOrders.filter(o => o.estado === 'entregado').length
});

export const getReceiptStats = () => ({
  total: mockReceipts.length,
  total_valor: mockReceipts.reduce((sum, r) => sum + r.valor, 0)
});
