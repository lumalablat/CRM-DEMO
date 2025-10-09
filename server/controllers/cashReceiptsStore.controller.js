import { query } from '../config/db.js';
import XLSX from 'xlsx';

// Obtener todos los recibos de caja con paginación y filtros
export async function getReceipts(req, res) {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '',
      cliente,
      asesor,
      unidadNegocio,
      estado,
      enviadoSAG,
      dateFrom,
      dateTo,
      orderId
    } = req.query;
    
    const offset = (page - 1) * limit;
    
    // Construir condiciones WHERE
    let whereConditions = [];
    let queryParams = [];
    
    // Búsqueda general
    if (search && search.trim()) {
      whereConditions.push(`(
        cash_receipts.id LIKE ? OR 
        cash_receipts.consecutivo LIKE ? OR
        cash_receipts.recibo_caja LIKE ? OR
        clients.nombre LIKE ? OR 
        users.full_name LIKE ? OR
        orders.consecutivo LIKE ?
      )`);
      const searchParam = `%${search.trim()}%`;
      queryParams.push(searchParam, searchParam, searchParam, searchParam, searchParam, searchParam);
    }
    
    // Filtro por cliente (selección múltiple) - a través de orders
    if (cliente && Array.isArray(cliente) && cliente.length > 0) {
      const clientePlaceholders = cliente.map(() => '?').join(',');
      whereConditions.push(`orders.client_id IN (${clientePlaceholders})`);
      queryParams.push(...cliente);
    }
    
    // Filtro por asesor (selección múltiple)
    if (asesor && Array.isArray(asesor) && asesor.length > 0) {
      const asesorPlaceholders = asesor.map(() => '?').join(',');
      whereConditions.push(`cash_receipts.created_by IN (${asesorPlaceholders})`);
      queryParams.push(...asesor);
    }
    
    // Filtro por pedido específico (order_id)
    if (orderId) {
      whereConditions.push(`cash_receipts.order_id = ?`);
      queryParams.push(parseInt(orderId));
    }
    
    // Filtro por unidad de negocio
    if (unidadNegocio && unidadNegocio.trim()) {
      whereConditions.push(`cash_receipts.unidad_negocio = ?`);
      queryParams.push(unidadNegocio.trim());
    }
    
    // Filtro por estado (selección múltiple)
    if (estado) {
      const estadoArray = Array.isArray(estado) ? estado : [estado];
      if (estadoArray.length > 0) {
        const estadoPlaceholders = estadoArray.map(() => '?').join(',');
        whereConditions.push(`cash_receipts.estado IN (${estadoPlaceholders})`);
        queryParams.push(...estadoArray.map(id => parseInt(id)));
      }
    }
    
    // Filtro por enviado a SAG
    if (enviadoSAG !== undefined && enviadoSAG !== '') {
      whereConditions.push(`cash_receipts.sended_to_sag = ?`);
      queryParams.push(parseInt(enviadoSAG));
    }
    
    // Filtro por rango de fechas (usando created_at)
    if (dateFrom && dateFrom.trim()) {
      whereConditions.push(`DATE(cash_receipts.created_at) >= ?`);
      queryParams.push(dateFrom.trim());
    }
    
    if (dateTo && dateTo.trim()) {
      whereConditions.push(`DATE(cash_receipts.created_at) <= ?`);
      queryParams.push(dateTo.trim());
    }
    
    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
    
    // Query principal (adaptado a estructura real de la tabla)
    const receiptsQuery = `
      SELECT 
        cash_receipts.*,
        clients.nombre as cliente_nombre,
        clients.email as cliente_email,
        users.full_name as creado_por_nombre,
        orders.consecutivo as pedido_consecutivo,
        cash_receipts_status.estado as estado_nombre
      FROM cash_receipts
      LEFT JOIN orders ON orders.id = cash_receipts.order_id
      LEFT JOIN clients ON clients.id = orders.client_id
      LEFT JOIN users ON users.id = cash_receipts.created_by
      LEFT JOIN cash_receipts_status ON cash_receipts_status.id = cash_receipts.estado
      ${whereClause}
      ORDER BY cash_receipts.id DESC
      LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
    `;
    
    const receipts = await query(receiptsQuery, queryParams);
    
    // Query para contar total
    const countQuery = `
      SELECT COUNT(*) as total
      FROM cash_receipts
      LEFT JOIN orders ON orders.id = cash_receipts.order_id
      LEFT JOIN clients ON clients.id = orders.client_id
      LEFT JOIN users ON users.id = cash_receipts.created_by
      ${whereClause}
    `;
    
    const countResult = await query(countQuery, queryParams);
    
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);
    
    res.json({
      success: true,
      data: receipts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: totalPages
      }
    });
    
  } catch (error) {
    console.error('Error obteniendo recibos:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo recibos',
      error: error.message
    });
  }
}

// Obtener estadísticas de recibos
export async function getStats(req, res) {
  try {
    const {
      search = '',
      cliente,
      asesor,
      unidadNegocio,
      estado,
      enviadoSAG,
      dateFrom,
      dateTo
    } = req.query;
    
    // Construir condiciones WHERE (igual que en getReceipts)
    let whereConditions = [];
    let queryParams = [];
    
    // Búsqueda general
    if (search && search.trim()) {
      whereConditions.push(`(
        cash_receipts.id LIKE ? OR 
        cash_receipts.consecutivo LIKE ? OR
        cash_receipts.recibo_caja LIKE ? OR
        clients.nombre LIKE ? OR 
        users.full_name LIKE ? OR
        orders.consecutivo LIKE ?
      )`);
      const searchParam = `%${search.trim()}%`;
      queryParams.push(searchParam, searchParam, searchParam, searchParam, searchParam, searchParam);
    }
    
    // Filtro por cliente - a través de orders
    if (cliente && Array.isArray(cliente) && cliente.length > 0) {
      const clientePlaceholders = cliente.map(() => '?').join(',');
      whereConditions.push(`orders.client_id IN (${clientePlaceholders})`);
      queryParams.push(...cliente);
    }
    
    // Filtro por asesor
    if (asesor && Array.isArray(asesor) && asesor.length > 0) {
      const asesorPlaceholders = asesor.map(() => '?').join(',');
      whereConditions.push(`cash_receipts.created_by IN (${asesorPlaceholders})`);
      queryParams.push(...asesor);
    }
    
    // Filtro por unidad de negocio
    if (unidadNegocio && unidadNegocio.trim()) {
      whereConditions.push(`cash_receipts.unidad_negocio = ?`);
      queryParams.push(unidadNegocio.trim());
    }
    
    // Filtro por estado
    if (estado) {
      const estadoArray = Array.isArray(estado) ? estado : [estado];
      if (estadoArray.length > 0) {
        const estadoPlaceholders = estadoArray.map(() => '?').join(',');
        whereConditions.push(`cash_receipts.estado IN (${estadoPlaceholders})`);
        queryParams.push(...estadoArray.map(id => parseInt(id)));
      }
    }
    
    // Filtro por enviado a SAG
    if (enviadoSAG !== undefined && enviadoSAG !== '') {
      whereConditions.push(`cash_receipts.sended_to_sag = ?`);
      queryParams.push(parseInt(enviadoSAG));
    }
    
    // Filtro por rango de fechas
    if (dateFrom && dateFrom.trim()) {
      whereConditions.push(`DATE(cash_receipts.created_at) >= ?`);
      queryParams.push(dateFrom.trim());
    }
    
    if (dateTo && dateTo.trim()) {
      whereConditions.push(`DATE(cash_receipts.created_at) <= ?`);
      queryParams.push(dateTo.trim());
    }
    
    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
    
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        COALESCE(SUM(cash_receipts.total), 0) as totalMonto,
        COUNT(CASE WHEN cash_receipts.estado = 1 THEN 1 END) as nuevos,
        COALESCE(SUM(CASE WHEN cash_receipts.estado = 1 THEN cash_receipts.total ELSE 0 END), 0) as nuevosMonto,
        COUNT(CASE WHEN cash_receipts.estado = 2 THEN 1 END) as anulados,
        COALESCE(SUM(CASE WHEN cash_receipts.estado = 2 THEN cash_receipts.total ELSE 0 END), 0) as anuladosMonto
      FROM cash_receipts
      LEFT JOIN orders ON orders.id = cash_receipts.order_id
      LEFT JOIN clients ON clients.id = orders.client_id
      LEFT JOIN users ON users.id = cash_receipts.created_by
      ${whereClause}
    `;
    
    const stats = await query(statsQuery, queryParams);
    
    res.json({
      success: true,
      data: stats[0]
    });
    
  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo estadísticas',
      error: error.message
    });
  }
}

// Obtener opciones para filtros
export async function getFilterOptions(req, res) {
  try {
    // Obtener clientes que tienen recibos (a través de orders)
    const clientesQuery = `
      SELECT DISTINCT clients.id, clients.nombre 
      FROM clients
      INNER JOIN orders ON orders.client_id = clients.id
      INNER JOIN cash_receipts ON cash_receipts.order_id = orders.id
      ORDER BY clients.nombre ASC
    `;
    const clientes = await query(clientesQuery);
    
    // Obtener asesores (usuarios que han creado recibos)
    const asesoresQuery = `
      SELECT DISTINCT users.id, users.full_name 
      FROM users
      INNER JOIN cash_receipts ON cash_receipts.created_by = users.id
      ORDER BY users.full_name ASC
    `;
    const asesores = await query(asesoresQuery);
    
    // Obtener unidades de negocio y transformarlas
    const unidadesNegocioQuery = `
      SELECT DISTINCT unidad_negocio 
      FROM cash_receipts 
      WHERE unidad_negocio IS NOT NULL AND unidad_negocio != ''
      ORDER BY unidad_negocio ASC
    `;
    const unidadesNegocioResult = await query(unidadesNegocioQuery);
    const unidadesNegocio = unidadesNegocioResult.map(row => {
      if (row.unidad_negocio === 'L') return 'Lumen';
      if (row.unidad_negocio === 'F') return 'Fokuss';
      return row.unidad_negocio;
    });
    
    // Obtener estados desde la tabla cash_receipts_status
    const estadosQuery = `
      SELECT id, estado as nombre
      FROM cash_receipts_status
      ORDER BY id ASC
    `;
    const estados = await query(estadosQuery);
    
    res.json({
      success: true,
      data: {
        clientes: clientes || [],
        asesores: asesores || [],
        unidadesNegocio: unidadesNegocio || [],
        estados: estados || []
      }
    });
    
  } catch (error) {
    console.error('Error obteniendo opciones de filtros:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo opciones de filtros',
      error: error.message
    });
  }
}

// Obtener un recibo específico
export async function getReceipt(req, res) {
  try {
    const { id } = req.params;
    
    const receiptQuery = `
      SELECT 
        cash_receipts.*,
        clients.nombre as cliente_nombre,
        clients.documento as cliente_documento,
        users.full_name as creado_por_nombre,
        orders.consecutivo as pedido_consecutivo
      FROM cash_receipts
      LEFT JOIN orders ON cash_receipts.order_id = orders.id
      LEFT JOIN clients ON orders.client_id = clients.id
      LEFT JOIN users ON cash_receipts.created_by = users.id
      WHERE cash_receipts.id = ?
    `;
    
    const receipts = await query(receiptQuery, [id]);
    
    if (receipts.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Recibo no encontrado'
      });
    }
    
    res.json({
      success: true,
      data: receipts[0]
    });
    
  } catch (error) {
    console.error('Error obteniendo recibo:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo recibo',
      error: error.message
    });
  }
}

// Crear nuevo recibo de caja
export async function createReceipt(req, res) {
  try {
    const { 
      order_id, 
      total, 
      observaciones,
      tipo_transaccion,
      entidad_origen,
      nro_transaccion,
      valor
    } = req.body;
    const userId = req.user.id;

    // Validaciones
    if (!order_id) {
      return res.status(400).json({
        success: false,
        message: 'El ID del pedido es requerido'
      });
    }

    if (!tipo_transaccion) {
      return res.status(400).json({
        success: false,
        message: 'El tipo de transacción es requerido'
      });
    }

    if (!entidad_origen) {
      return res.status(400).json({
        success: false,
        message: 'La entidad origen es requerida'
      });
    }

    if (!nro_transaccion || !nro_transaccion.trim()) {
      return res.status(400).json({
        success: false,
        message: 'El número de transacción es requerido'
      });
    }

    if (!valor || parseFloat(valor) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'El valor debe ser mayor a 0'
      });
    }

    // El total del recibo es igual al valor de la transacción
    const totalRecibo = parseFloat(valor);

    // Obtener datos del pedido
    const orderQuery = `
      SELECT o.id, o.consecutivo, o.unidad_negocio, o.total, o.client_id, c.nombre as cliente_nombre, c.email as cliente_email
      FROM orders o
      LEFT JOIN clients c ON c.id = o.client_id
      WHERE o.id = ?
    `;
    const orders = await query(orderQuery, [order_id]);

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pedido no encontrado'
      });
    }

    const order = orders[0];

    // Determinar recibo_caja basado en unidad_negocio
    const recibo_caja = order.unidad_negocio === 'F' ? 'T' : (order.unidad_negocio === 'L' ? 'L' : null);

    // Generar consecutivo SOLO si recibo_caja='T'
    let consecutivo = null;
    if (recibo_caja === 'T') {
      const consecutivoQuery = `
        SELECT COALESCE(MAX(CAST(consecutivo AS UNSIGNED)), 0) + 1 as siguiente
        FROM cash_receipts
        WHERE recibo_caja = 'T'
      `;
      const consecutivoResult = await query(consecutivoQuery);
      consecutivo = consecutivoResult[0].siguiente;
      console.log('🔢 Nuevo consecutivo para recibo_caja=T:', consecutivo);
    }

    // Insertar recibo en cash_receipts
    const insertReceiptQuery = `
      INSERT INTO cash_receipts (
        consecutivo,
        unidad_negocio,
        recibo_caja,
        order_id,
        created_by,
        created_at,
        updated_by,
        updated_at,
        deleted_at,
        estado,
        detalles,
        total,
        sended_to_sag
      ) VALUES (?, ?, ?, ?, ?, NOW(), ?, NOW(), NULL, ?, ?, ?, ?)
    `;

    const receiptResult = await query(insertReceiptQuery, [
      consecutivo,
      order.unidad_negocio,
      recibo_caja,
      order_id,
      userId,
      userId,
      1, // Estado: 1 = Nuevo/Activo
      observaciones || null,
      totalRecibo,
      0  // No enviado a SAG
    ]);

    const receiptId = receiptResult.insertId;

    // Insertar transacción en cash_transactions
    const insertTransactionQuery = `
      INSERT INTO cash_transactions (
        cash_receipt_id,
        medio_pago,
        entidad,
        transaccion,
        valor
      ) VALUES (?, ?, ?, ?, ?)
    `;

    await query(insertTransactionQuery, [
      receiptId,
      parseInt(tipo_transaccion),
      parseInt(entidad_origen),
      nro_transaccion.trim(),
      totalRecibo
    ]);

    console.log('✅ Recibo de caja creado exitosamente');
    console.log('📦 Resumen del recibo:', {
      receipt_id: receiptId,
      consecutivo: consecutivo,
      recibo_caja: recibo_caja,
      unidad_negocio: order.unidad_negocio,
      order_id: order_id,
      total: totalRecibo
    });

    res.status(201).json({
      success: true,
      message: 'Recibo de caja creado exitosamente',
      data: {
        id: receiptId,
        consecutivo,
        order_id,
        total: totalRecibo,
        cliente_nombre: order.cliente_nombre,
        cliente_email: order.cliente_email
      }
    });

  } catch (error) {
    console.error('Error creando recibo:', error);
    res.status(500).json({
      success: false,
      message: 'Error creando recibo de caja',
      error: error.message
    });
  }
}

// Obtener tipos de transacción
export async function getTiposTransaccion(req, res) {
  try {
    const tiposQuery = `
      SELECT id, nombre, banco, id_sag, codigo_sag
      FROM tipo_transaccion
      WHERE deleted_at IS NULL
      ORDER BY nombre ASC
    `;
    
    const tipos = await query(tiposQuery);
    
    res.json({
      success: true,
      data: tipos
    });
    
  } catch (error) {
    console.error('Error obteniendo tipos de transacción:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo tipos de transacción',
      error: error.message
    });
  }
}

// Obtener entidades origen
export async function getEntidadesOrigen(req, res) {
  try {
    const entidadesQuery = `
      SELECT id, nombre
      FROM entidad_origen
      WHERE deleted_at IS NULL
      ORDER BY nombre ASC
    `;
    
    const entidades = await query(entidadesQuery);
    
    res.json({
      success: true,
      data: entidades
    });
    
  } catch (error) {
    console.error('Error obteniendo entidades origen:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo entidades origen',
      error: error.message
    });
  }
}

// Exportar recibos de caja a Excel
export async function exportReceipts(req, res) {
  try {
    const { 
      search = '', 
      asesor = '', 
      unidadNegocio = '', 
      estado = '',
      enviadoSAG = '',
      dateFrom = '',
      dateTo = ''
    } = req.query;
    
    // Construir condiciones WHERE
    let whereConditions = [];
    let queryParams = [];
    
    // Búsqueda general
    if (search && typeof search === 'string' && search.trim()) {
      whereConditions.push(`(
        cr.consecutivo LIKE ? OR 
        cr.id LIKE ? OR
        o.consecutivo LIKE ? OR
        c.nombre LIKE ? OR 
        u.full_name LIKE ? OR 
        cr.unidad_negocio LIKE ?
      )`);
      const searchPattern = `%${search.trim()}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }
    
    if (asesor && asesor.length > 0) {
      const asesorPlaceholders = asesor.map(() => '?').join(',');
      whereConditions.push(`cr.created_by IN (${asesorPlaceholders})`);
      queryParams.push(...asesor);
    }
    
    if (unidadNegocio) {
      whereConditions.push('cr.unidad_negocio = ?');
      queryParams.push(unidadNegocio);
    }
    
    if (estado && estado.length > 0) {
      const estadoPlaceholders = estado.map(() => '?').join(',');
      whereConditions.push(`cr.estado IN (${estadoPlaceholders})`);
      queryParams.push(...estado);
    }
    
    if (enviadoSAG !== '') {
      whereConditions.push('cr.sended_to_sag = ?');
      queryParams.push(enviadoSAG === 'true' || enviadoSAG === '1' ? 1 : 0);
    }
    
    if (dateFrom) {
      whereConditions.push('DATE(cr.created_at) >= ?');
      queryParams.push(dateFrom);
    }
    
    if (dateTo) {
      whereConditions.push('DATE(cr.created_at) <= ?');
      queryParams.push(dateTo);
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    // Limitar exportación a máximo 10,000 registros por seguridad
    const countSql = `
      SELECT COUNT(*) as total 
      FROM cash_receipts cr
      LEFT JOIN orders o ON cr.order_id = o.id
      LEFT JOIN clients c ON o.client_id = c.id
      LEFT JOIN users u ON cr.created_by = u.id
      ${whereClause}
    `;
    
    const [countResult] = await query(countSql, queryParams);
    
    if (countResult.total > 10000) {
      return res.status(400).json({ 
        message: 'Demasiados registros para exportar. Máximo 10,000 registros permitidos.',
        total: countResult.total 
      });
    }
    
    // Obtener todos los datos para exportar
    const exportSql = `
      SELECT 
        cr.consecutivo as 'Consecutivo',
        cr.id as 'ID Recibo',
        o.consecutivo as 'Pedido Consecutivo',
        o.id as 'ID Pedido',
        c.nombre as 'Cliente',
        c.documento as 'Documento Cliente',
        u.full_name as 'Asesor',
        cr.unidad_negocio as 'Unidad de Negocio',
        CASE 
          WHEN cr.sended_to_sag = 1 THEN 'Sí'
          ELSE 'No'
        END as 'Enviado a SAG',
        CASE 
          WHEN cr.estado = 1 THEN 'Nuevo'
          WHEN cr.estado = 2 THEN 'Procesado'
          WHEN cr.estado = 3 THEN 'Anulado'
          ELSE 'Desconocido'
        END as 'Estado',
        cr.total as 'Valor Total',
        cr.detalles as 'Observaciones',
        DATE_FORMAT(cr.created_at, '%d/%m/%Y %H:%i') as 'Fecha Creación',
        DATE_FORMAT(cr.updated_at, '%d/%m/%Y %H:%i') as 'Última Actualización'
      FROM cash_receipts cr
      LEFT JOIN orders o ON cr.order_id = o.id
      LEFT JOIN clients c ON o.client_id = c.id
      LEFT JOIN users u ON cr.created_by = u.id
      ${whereClause}
      ORDER BY cr.consecutivo DESC, cr.created_at DESC
    `;
    
    const receipts = await query(exportSql, queryParams);
    
    // Crear libro de trabajo Excel
    const workbook = XLSX.utils.book_new();
    
    // Hoja principal con datos de recibos
    const worksheet = XLSX.utils.json_to_sheet(receipts);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Recibos de Caja');
    
    // Hoja de metadatos
    const metadata = [
      ['Reporte de Recibos de Caja Tienda - Fokuss CRM'],
      [''],
      ['Fecha de Generación:', new Date().toLocaleString('es-ES')],
      ['Total de Registros:', receipts.length],
      [''],
      ['Filtros Aplicados:'],
      ['Búsqueda:', search || 'Ninguna'],
      ['Asesor:', asesor || 'Todos'],
      ['Unidad de Negocio:', unidadNegocio || 'Todas'],
      ['Estado:', estado || 'Todos'],
      ['Enviado a SAG:', enviadoSAG === 'true' || enviadoSAG === '1' ? 'Sí' : enviadoSAG === 'false' || enviadoSAG === '0' ? 'No' : 'Todos'],
      ['Fecha Desde:', dateFrom || 'No especificada'],
      ['Fecha Hasta:', dateTo || 'No especificada']
    ];
    
    const metadataWorksheet = XLSX.utils.aoa_to_sheet(metadata);
    XLSX.utils.book_append_sheet(workbook, metadataWorksheet, 'Información');
    
    // Generar buffer del archivo Excel
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    // Configurar headers para descarga
    const filename = `Recibos_Caja_Tienda_Fokuss_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', excelBuffer.length);
    
    // Enviar archivo
    res.send(excelBuffer);
    
  } catch (error) {
    console.error('Error exporting receipts:', error);
    res.status(500).json({ message: 'Error al exportar recibos de caja' });
  }
}

