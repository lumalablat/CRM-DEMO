import { query } from '../config/db.js';
import XLSX from 'xlsx';

// Obtener cotizaciones de tienda con filtros y paginación
export async function getQuotes(req, res) {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '',
      tipoInmueble, 
      idCotizacion, 
      fechaVencimiento, 
      asesor, 
      unidadNegocio, 
      centroCosto, 
      estado 
    } = req.query;
    
    // Debug: Log the received parameters
    console.log('🔍 Debug - Received query parameters:', {
      centroCosto,
      asesor,
      estado,
      tipoInmueble
    });
    
    const offset = (page - 1) * limit;
    
    // Construir condiciones WHERE
    let whereConditions = [];
    let queryParams = [];
    
    // Búsqueda general
    if (search && search.trim()) {
      whereConditions.push(`(
        quotes.id LIKE ? OR 
        clients.nombre LIKE ? OR 
        users.full_name LIKE ? OR 
        quotes.unidad_negocio LIKE ? OR 
        cost_center.nombre LIKE ? OR
        quote_status.estado LIKE ? OR
        types_property.tipo_inmueble LIKE ?
      )`);
      const searchPattern = `%${search.trim()}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }
    
    if (tipoInmueble) {
      whereConditions.push('quotes.tipo_inmueble_id = ?');
      queryParams.push(tipoInmueble);
    }
    
    if (idCotizacion) {
      whereConditions.push('quotes.id = ?');
      queryParams.push(idCotizacion);
    }
    
    if (asesor && asesor.length > 0) {
      const asesorPlaceholders = asesor.map(() => '?').join(',');
      whereConditions.push(`quotes.created_by IN (${asesorPlaceholders})`);
      queryParams.push(...asesor);
    }
    
    if (unidadNegocio) {
      whereConditions.push('quotes.unidad_negocio = ?');
      queryParams.push(unidadNegocio);
    }
    
    if (centroCosto && centroCosto.length > 0) {
      console.log('🔍 Debug - Processing centroCosto filter:', centroCosto);
      const centroCostoPlaceholders = centroCosto.map(() => '?').join(',');
      whereConditions.push(`quotes.centro_costo IN (${centroCostoPlaceholders})`);
      queryParams.push(...centroCosto);
      console.log('🔍 Debug - centroCosto WHERE condition:', `quotes.centro_costo IN (${centroCostoPlaceholders})`);
      console.log('🔍 Debug - centroCosto query params:', centroCosto);
    }
    
    if (estado && estado.length > 0) {
      const estadoPlaceholders = estado.map(() => '?').join(',');
      whereConditions.push(`quotes.estado IN (${estadoPlaceholders})`);
      queryParams.push(...estado);
    }
    
    if (fechaVencimiento) {
      console.log('🔍 Debug - Processing fechaVencimiento filter:', fechaVencimiento);
      // Si es una fecha específica (formato YYYY-MM-DD)
      if (fechaVencimiento.match(/^\d{4}-\d{2}-\d{2}$/)) {
        console.log('🔍 Debug - fechaVencimiento is specific date, adding filter');
        whereConditions.push('quotes.fecha_vencimiento = ?');
        queryParams.push(fechaVencimiento);
        console.log('🔍 Debug - fechaVencimiento WHERE condition:', 'quotes.fecha_vencimiento = ?');
        console.log('🔍 Debug - fechaVencimiento query params:', fechaVencimiento);
      } else {
        console.log('🔍 Debug - fechaVencimiento is preset, processing...');
        // Implementar lógica de filtro por fecha de vencimiento según presets
        switch (fechaVencimiento) {
          case 'vencidas':
            whereConditions.push('quotes.fecha_vencimiento < CURDATE()');
            break;
          case 'esta_semana':
            whereConditions.push('quotes.fecha_vencimiento BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)');
            break;
          case 'este_mes':
            whereConditions.push('quotes.fecha_vencimiento BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)');
            break;
          case 'proximos_30':
            whereConditions.push('quotes.fecha_vencimiento BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)');
            break;
        }
      }
    }
    
    // Filtros de fecha de creación
    if (req.query.dateFrom) {
      console.log('🔍 Debug - Processing dateFrom filter:', req.query.dateFrom);
      whereConditions.push('DATE(quotes.created_at) >= ?');
      queryParams.push(req.query.dateFrom);
      console.log('🔍 Debug - dateFrom WHERE condition:', 'DATE(quotes.created_at) >= ?');
    }
    
    if (req.query.dateTo) {
      console.log('🔍 Debug - Processing dateTo filter:', req.query.dateTo);
      whereConditions.push('DATE(quotes.created_at) <= ?');
      queryParams.push(req.query.dateTo);
      console.log('🔍 Debug - dateTo WHERE condition:', 'DATE(quotes.created_at) <= ?');
    }
    
    console.log('🔍 Debug - Final whereConditions:', whereConditions);
    console.log('🔍 Debug - Final queryParams:', queryParams);
    
    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
    
    // Consulta principal con paginación
    const quotesQuery = `
      SELECT 
        quotes.id,
        clients.nombre as cliente,
        quotes.total,
        quotes.created_at,
        quotes.fecha_vencimiento,
        users.full_name as asesor,
        quotes.unidad_negocio,
        cost_center.nombre as centro_costo,
        quote_status.estado,
        types_property.tipo_inmueble,
        quotes.motivo_anulacion
      FROM quotes
      LEFT JOIN clients ON clients.id = quotes.client_id
      LEFT JOIN users ON users.id = quotes.created_by
      LEFT JOIN cost_center ON cost_center.id = quotes.centro_costo
      LEFT JOIN quote_status ON quote_status.id = quotes.estado
      LEFT JOIN types_property ON types_property.id = quotes.tipo_inmueble_id
      ${whereClause}
      ORDER BY quotes.created_at DESC
      LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
    `;
    
    console.log('🔍 Debug - Final SQL Query:', quotesQuery);
    console.log('🔍 Debug - Final SQL Params:', queryParams);
    
    const quotes = await query(quotesQuery, queryParams);
    
    console.log('🔍 Debug - Query results (first 3 quotes):', quotes.slice(0, 3).map(q => ({
      id: q.id,
      cliente: q.cliente,
      fecha_vencimiento: q.fecha_vencimiento,
      created_at: q.created_at
    })));
    
    // Consulta para contar total
    const countQuery = `
      SELECT COUNT(*) as total
      FROM quotes
      LEFT JOIN clients ON clients.id = quotes.client_id
      LEFT JOIN users ON users.id = quotes.created_by
      LEFT JOIN cost_center ON cost_center.id = quotes.centro_costo
      LEFT JOIN quote_status ON quote_status.id = quotes.estado
      LEFT JOIN types_property ON types_property.id = quotes.tipo_inmueble_id
      ${whereClause}
    `;
    
    const countResult = await query(countQuery, queryParams);
    const total = countResult[0].total;
    const pages = Math.ceil(total / limit);
    
    res.json({
      success: true,
      data: quotes,
      pagination: {
        page: parseInt(page),
        pages,
        total,
        limit: parseInt(limit)
      }
    });
    
  } catch (error) {
    console.error('Error obteniendo cotizaciones:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo cotizaciones',
      error: error.message
    });
  }
}

// Obtener estadísticas de cotizaciones
export async function getStats(req, res) {
  try {
    const { 
      search = '',
      tipoInmueble, 
      idCotizacion, 
      fechaVencimiento, 
      asesor, 
      unidadNegocio, 
      centroCosto, 
      estado 
    } = req.query;
    
    // Construir condiciones WHERE para estadísticas
    let whereConditions = [];
    let queryParams = [];
    
    // Aplicar la misma búsqueda que en getQuotes
    if (search && search.trim()) {
      whereConditions.push(`(
        quotes.id LIKE ? OR 
        clients.nombre LIKE ? OR 
        users.full_name LIKE ? OR 
        quotes.unidad_negocio LIKE ? OR 
        cost_center.nombre LIKE ? OR
        quote_status.estado LIKE ? OR
        types_property.tipo_inmueble LIKE ?
      )`);
      const searchPattern = `%${search.trim()}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }
    
    // Aplicar los mismos filtros que en getQuotes
    if (tipoInmueble) {
      whereConditions.push('quotes.tipo_inmueble_id = ?');
      queryParams.push(tipoInmueble);
    }
    
    if (idCotizacion) {
      whereConditions.push('quotes.id = ?');
      queryParams.push(idCotizacion);
    }
    
    if (asesor && asesor.length > 0) {
      const asesorPlaceholders = asesor.map(() => '?').join(',');
      whereConditions.push(`quotes.created_by IN (${asesorPlaceholders})`);
      queryParams.push(...asesor);
    }
    
    if (unidadNegocio) {
      whereConditions.push('quotes.unidad_negocio = ?');
      queryParams.push(unidadNegocio);
    }
    
    if (centroCosto && centroCosto.length > 0) {
      console.log('🔍 Debug - Processing centroCosto filter:', centroCosto);
      const centroCostoPlaceholders = centroCosto.map(() => '?').join(',');
      whereConditions.push(`quotes.centro_costo IN (${centroCostoPlaceholders})`);
      queryParams.push(...centroCosto);
      console.log('🔍 Debug - centroCosto WHERE condition:', `quotes.centro_costo IN (${centroCostoPlaceholders})`);
      console.log('🔍 Debug - centroCosto query params:', centroCosto);
    }
    
    if (estado && estado.length > 0) {
      const estadoPlaceholders = estado.map(() => '?').join(',');
      whereConditions.push(`quotes.estado IN (${estadoPlaceholders})`);
      queryParams.push(...estado);
    }
    
    if (fechaVencimiento) {
      console.log('🔍 Debug Stats - Processing fechaVencimiento filter:', fechaVencimiento);
      // Si es una fecha específica (formato YYYY-MM-DD)
      if (fechaVencimiento.match(/^\d{4}-\d{2}-\d{2}$/)) {
        console.log('🔍 Debug Stats - fechaVencimiento is specific date, adding filter');
        whereConditions.push('quotes.fecha_vencimiento = ?');
        queryParams.push(fechaVencimiento);
        console.log('🔍 Debug Stats - fechaVencimiento WHERE condition:', 'quotes.fecha_vencimiento = ?');
        console.log('🔍 Debug Stats - fechaVencimiento query params:', fechaVencimiento);
      } else {
        console.log('🔍 Debug Stats - fechaVencimiento is preset, processing...');
        // Implementar lógica de filtro por fecha de vencimiento según presets
        switch (fechaVencimiento) {
          case 'vencidas':
            whereConditions.push('quotes.fecha_vencimiento < CURDATE()');
            break;
          case 'esta_semana':
            whereConditions.push('quotes.fecha_vencimiento BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)');
            break;
          case 'este_mes':
            whereConditions.push('quotes.fecha_vencimiento BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)');
            break;
          case 'proximos_30':
            whereConditions.push('quotes.fecha_vencimiento BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)');
            break;
        }
      }
    }
    
    // Filtros de fecha de creación
    if (req.query.dateFrom) {
      console.log('🔍 Debug Stats - Processing dateFrom filter:', req.query.dateFrom);
      whereConditions.push('DATE(quotes.created_at) >= ?');
      queryParams.push(req.query.dateFrom);
      console.log('🔍 Debug Stats - dateFrom WHERE condition:', 'DATE(quotes.created_at) >= ?');
    }
    
    if (req.query.dateTo) {
      console.log('🔍 Debug Stats - Processing dateTo filter:', req.query.dateTo);
      whereConditions.push('DATE(quotes.created_at) <= ?');
      queryParams.push(req.query.dateTo);
      console.log('🔍 Debug Stats - dateTo WHERE condition:', 'DATE(quotes.created_at) <= ?');
    }
    
    console.log('🔍 Debug Stats - Final whereConditions:', whereConditions);
    console.log('🔍 Debug Stats - Final queryParams:', queryParams);
    
    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
    
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN quotes.estado = 3 THEN 1 END) as convertidas,
        COUNT(CASE WHEN quotes.estado = 2 THEN 1 END) as enProceso,
        COUNT(CASE WHEN quotes.estado = 4 THEN 1 END) as anuladas,
        COALESCE(SUM(quotes.total), 0) as totalValor,
        COALESCE(SUM(CASE WHEN quotes.estado = 3 THEN quotes.total ELSE 0 END), 0) as convertidasValor,
        COALESCE(SUM(CASE WHEN quotes.estado = 2 THEN quotes.total ELSE 0 END), 0) as enProcesoValor,
        COALESCE(SUM(CASE WHEN quotes.estado = 4 THEN quotes.total ELSE 0 END), 0) as anuladasValor
      FROM quotes
      LEFT JOIN clients ON clients.id = quotes.client_id
      LEFT JOIN users ON users.id = quotes.created_by
      LEFT JOIN cost_center ON cost_center.id = quotes.centro_costo
      LEFT JOIN quote_status ON quote_status.id = quotes.estado
      LEFT JOIN types_property ON types_property.id = quotes.tipo_inmueble_id
      ${whereClause}
    `;
    
    console.log('🔍 Debug Stats - Final SQL Query:', statsQuery);
    console.log('🔍 Debug Stats - Final SQL Params:', queryParams);
    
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

// Anular cotización
export async function anularQuote(req, res) {
  try {
    const { id } = req.params;
    const { motivo } = req.body;
    
    if (!motivo || motivo.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'El motivo de anulación debe tener al menos 10 caracteres'
      });
    }
    
    // Actualizar la cotización
    const updateQuery = `
      UPDATE quotes 
      SET estado = 4, motivo_anulacion = ?, updated_at = NOW()
      WHERE id = ?
    `;
    
    const result = await query(updateQuery, [motivo.trim(), id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cotización no encontrada'
      });
    }
    
    res.json({
      success: true,
      message: 'Cotización anulada exitosamente',
      data: {
        id: parseInt(id),
        estado: 4,
        motivo_anulacion: motivo.trim()
      }
    });
    
  } catch (error) {
    console.error('Error anulando cotización:', error);
    res.status(500).json({
      success: false,
      message: 'Error anulando cotización',
      error: error.message
    });
  }
}

// Obtener opciones para filtros
export async function getFilterOptions(req, res) {
  try {
    // Obtener asesores que han creado cotizaciones
    const asesoresQuery = `
      SELECT DISTINCT u.id, u.full_name 
      FROM users u
      INNER JOIN quotes q ON q.created_by = u.id
      ORDER BY u.full_name
    `;
    
    // Obtener centros de costo únicos de cotizaciones
    const centrosQuery = `
      SELECT DISTINCT cost_center.id, cost_center.nombre
      FROM quotes 
      LEFT JOIN cost_center ON cost_center.id = quotes.centro_costo
      WHERE cost_center.nombre IS NOT NULL AND cost_center.nombre != ''
      ORDER BY cost_center.nombre
    `;
    
    // Obtener todos los estados únicos
    const estadosQuery = `
      SELECT DISTINCT quote_status.id, quote_status.estado
      FROM quotes 
      LEFT JOIN quote_status ON quote_status.id = quotes.estado
      WHERE quote_status.estado IS NOT NULL
      ORDER BY quote_status.estado
    `;
    
    // Obtener tipos de inmueble únicos
    const tiposQuery = `
      SELECT DISTINCT types_property.id, types_property.tipo_inmueble
      FROM quotes 
      LEFT JOIN types_property ON types_property.id = quotes.tipo_inmueble_id
      WHERE types_property.tipo_inmueble IS NOT NULL AND types_property.tipo_inmueble != ''
      ORDER BY types_property.tipo_inmueble
    `;
    
    // Obtener unidades de negocio únicas
    const uenQuery = `
      SELECT DISTINCT unidad_negocio 
      FROM quotes 
      WHERE unidad_negocio IS NOT NULL AND unidad_negocio != ''
      ORDER BY unidad_negocio
    `;
    
    const [asesores, centros, estados, tipos, uen] = await Promise.all([
      query(asesoresQuery),
      query(centrosQuery),
      query(estadosQuery),
      query(tiposQuery),
      query(uenQuery)
    ]);

    
    res.json({
      success: true,
      data: {
        asesores,
        centrosCosto: centros.map(c => ({ id: c.id, nombre: c.nombre })),
        estados: estados.map(e => ({ id: e.id, estado: e.estado })),
        tiposInmueble: tipos.map(t => ({ id: t.id, tipo_inmueble: t.tipo_inmueble })),
        unidadesNegocio: uen.map(u => u.unidad_negocio)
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

// Obtener tipos de referidos
export async function getTiposReferidos(req, res) {
  try {
    const tiposQuery = 'SELECT * FROM tipos_referidos ORDER BY tipo';
    const tipos = await query(tiposQuery);
    
    res.json({
      success: true,
      data: tipos
    });
  } catch (error) {
    console.error('Error obteniendo tipos de referidos:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo tipos de referidos',
      error: error.message
    });
  }
}

// Obtener referidos
export async function getReferidos(req, res) {
  try {
    const referidosQuery = 'SELECT * FROM lista_referidosAliados ORDER BY nombre';
    const referidos = await query(referidosQuery);
    
    res.json({
      success: true,
      data: referidos
    });
  } catch (error) {
    console.error('Error obteniendo referidos:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo referidos',
      error: error.message
    });
  }
}

// Obtener formas de pago
export async function getFormasPago(req, res) {
  try {
    const formasQuery = 'SELECT * FROM formas_pagos ORDER BY forma_pago';
    const formas = await query(formasQuery);
    
    res.json({
      success: true,
      data: formas
    });
  } catch (error) {
    console.error('Error obteniendo formas de pago:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo formas de pago',
      error: error.message
    });
  }
}

// Obtener tipos de inmueble
export async function getTiposInmueble(req, res) {
  try {
    const tiposQuery = 'SELECT * FROM types_property ORDER BY tipo_inmueble';
    const tipos = await query(tiposQuery);
    
    res.json({
      success: true,
      data: tipos
    });
  } catch (error) {
    console.error('Error obteniendo tipos de inmueble:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo tipos de inmueble',
      error: error.message
    });
  }
}

// Crear nueva cotización
export async function createQuote(req, res) {
  try {
    const {
      client_id,
      fecha_vencimiento,
      unidad_negocio,
      tipo_referidos,
      referido,
      centro_costo,
      forma_pago,
      tiempo_entrega,
      direccion_entrega,
      ciudad_entrega,
      tipo_inmueble,
      descuento,
      nota_despacho
    } = req.body;

    // Validaciones básicas
    if (!client_id) {
      return res.status(400).json({
        success: false,
        message: 'El cliente es requerido'
      });
    }

    if (!fecha_vencimiento) {
      return res.status(400).json({
        success: false,
        message: 'La fecha de vencimiento es requerida'
      });
    }

    if (!unidad_negocio) {
      return res.status(400).json({
        success: false,
        message: 'La unidad de negocio es requerida'
      });
    }

    if (!centro_costo) {
      return res.status(400).json({
        success: false,
        message: 'El centro de costos es requerido'
      });
    }

    if (!forma_pago) {
      return res.status(400).json({
        success: false,
        message: 'La forma de pago es requerida'
      });
    }

    if (!tiempo_entrega || tiempo_entrega < 1 || tiempo_entrega > 30) {
      return res.status(400).json({
        success: false,
        message: 'El tiempo de entrega debe ser entre 1 y 30 días'
      });
    }

    if (!direccion_entrega) {
      return res.status(400).json({
        success: false,
        message: 'La dirección de entrega es requerida'
      });
    }

    if (!ciudad_entrega) {
      return res.status(400).json({
        success: false,
        message: 'La ciudad de entrega es requerida'
      });
    }

    if (!tipo_inmueble) {
      return res.status(400).json({
        success: false,
        message: 'El tipo de inmueble es requerido'
      });
    }

    // Insertar nueva cotización
    const insertQuery = `
      INSERT INTO quotes (
        client_id,
        fecha_vencimiento,
        unidad_negocio,
        tipo_referidos,
        referido,
        centro_costo,
        forma_pago,
        tiempo_entrega,
        direccion_entrega,
        ciudad_entrega,
        tipo_inmueble_id,
        descuento,
        nota_despacho,
        estado,
        converted_to_order,
        created_by,
        updated_by,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 6, 0, ?, ?, NOW(), NOW())
    `;

    const result = await query(insertQuery, [
      client_id,
      fecha_vencimiento,
      unidad_negocio,
      tipo_referidos || null,
      referido || null,
      centro_costo,
      forma_pago,
      tiempo_entrega,
      direccion_entrega,
      ciudad_entrega,
      tipo_inmueble,
      descuento || null,
      nota_despacho || null,
      req.user.id, // created_by
      req.user.id  // updated_by
    ]);

    res.json({
      success: true,
      message: 'Cotización creada exitosamente',
      data: {
        id: result.insertId,
        client_id,
        fecha_vencimiento,
        unidad_negocio
      }
    });

  } catch (error) {
    console.error('Error creando cotización:', error);
    res.status(500).json({
      success: false,
      message: 'Error creando cotización',
      error: error.message
    });
  }
}

// Exportar cotizaciones de tienda a Excel
export async function exportQuotes(req, res) {
  try {
    const { 
      search = '', 
      tipoInmueble = '', 
      idCotizacion = '', 
      fechaVencimiento = '', 
      asesor = '', 
      unidadNegocio = '', 
      centroCosto = '', 
      estado = '',
      dateFrom = '',
      dateTo = ''
    } = req.query;
    
    // Construir condiciones WHERE (reutilizar lógica de getQuotes)
    let whereConditions = [];
    let queryParams = [];
    
    // Búsqueda general
    if (search && search.trim()) {
      whereConditions.push(`(
        quotes.id LIKE ? OR 
        clients.nombre LIKE ? OR 
        users.full_name LIKE ? OR 
        quotes.unidad_negocio LIKE ? OR 
        cost_center.nombre LIKE ? OR
        quote_status.estado LIKE ? OR
        types_property.tipo_inmueble LIKE ?
      )`);
      const searchPattern = `%${search.trim()}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }
    
    if (tipoInmueble) {
      whereConditions.push('quotes.tipo_inmueble_id = ?');
      queryParams.push(tipoInmueble);
    }
    
    if (idCotizacion) {
      whereConditions.push('quotes.id = ?');
      queryParams.push(idCotizacion);
    }
    
    if (asesor && asesor.length > 0) {
      const asesorPlaceholders = asesor.map(() => '?').join(',');
      whereConditions.push(`quotes.created_by IN (${asesorPlaceholders})`);
      queryParams.push(...asesor);
    }
    
    if (unidadNegocio) {
      whereConditions.push('quotes.unidad_negocio = ?');
      queryParams.push(unidadNegocio);
    }
    
    if (centroCosto && centroCosto.length > 0) {
      const centroCostoPlaceholders = centroCosto.map(() => '?').join(',');
      whereConditions.push(`quotes.centro_costo IN (${centroCostoPlaceholders})`);
      queryParams.push(...centroCosto);
    }
    
    if (estado && estado.length > 0) {
      const estadoPlaceholders = estado.map(() => '?').join(',');
      whereConditions.push(`quotes.estado IN (${estadoPlaceholders})`);
      queryParams.push(...estado);
    }
    
    if (fechaVencimiento) {
      switch (fechaVencimiento) {
        case 'vencidas':
          whereConditions.push('quotes.fecha_vencimiento < CURDATE()');
          break;
        case 'esta_semana':
          whereConditions.push('quotes.fecha_vencimiento BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)');
          break;
        case 'este_mes':
          whereConditions.push('quotes.fecha_vencimiento BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)');
          break;
      }
    }
    
    if (dateFrom) {
      whereConditions.push('DATE(quotes.created_at) >= ?');
      queryParams.push(dateFrom);
    }
    
    if (dateTo) {
      whereConditions.push('DATE(quotes.created_at) <= ?');
      queryParams.push(dateTo);
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    // Limitar exportación a máximo 10,000 registros por seguridad
    const countSql = `
      SELECT COUNT(*) as total 
      FROM quotes 
      LEFT JOIN clients ON quotes.cliente_id = clients.id 
      LEFT JOIN users ON quotes.created_by = users.id 
      LEFT JOIN cost_center ON quotes.centro_costo = cost_center.id 
      LEFT JOIN quote_status ON quotes.estado = quote_status.id 
      LEFT JOIN types_property ON types_property.id = quotes.tipo_inmueble_id 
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
        quotes.id as 'ID Cotización',
        clients.nombre as 'Cliente',
        clients.documento as 'Documento Cliente',
        users.full_name as 'Asesor',
        quotes.unidad_negocio as 'Unidad de Negocio',
        cost_center.nombre as 'Centro de Costo',
        types_property.tipo_inmueble as 'Tipo de Inmueble',
        quote_status.estado as 'Estado',
        quotes.valor_total as 'Valor Total',
        quotes.descuento as 'Descuento',
        quotes.iva as 'IVA',
        quotes.valor_final as 'Valor Final',
        DATE_FORMAT(quotes.fecha_vencimiento, '%d/%m/%Y') as 'Fecha Vencimiento',
        DATE_FORMAT(quotes.created_at, '%d/%m/%Y %H:%i') as 'Fecha Creación',
        DATE_FORMAT(quotes.updated_at, '%d/%m/%Y %H:%i') as 'Última Actualización'
      FROM quotes 
      LEFT JOIN clients ON quotes.cliente_id = clients.id 
      LEFT JOIN users ON quotes.created_by = users.id 
      LEFT JOIN cost_center ON quotes.centro_costo = cost_center.id 
      LEFT JOIN quote_status ON quotes.estado = quote_status.id 
      LEFT JOIN types_property ON types_property.id = quotes.tipo_inmueble_id 
      ${whereClause}
      ORDER BY quotes.created_at DESC
    `;
    
    const quotes = await query(exportSql, queryParams);
    
    // Crear libro de trabajo Excel
    const workbook = XLSX.utils.book_new();
    
    // Hoja principal con datos de cotizaciones
    const worksheet = XLSX.utils.json_to_sheet(quotes);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Cotizaciones');
    
    // Hoja de metadatos
    const metadata = [
      ['Reporte de Cotizaciones Tienda - Fokuss CRM'],
      [''],
      ['Fecha de Generación:', new Date().toLocaleString('es-ES')],
      ['Total de Registros:', quotes.length],
      [''],
      ['Filtros Aplicados:'],
      ['Búsqueda:', search || 'Ninguna'],
      ['Tipo de Inmueble:', tipoInmueble || 'Todos'],
      ['ID Cotización:', idCotizacion || 'Ninguno'],
      ['Fecha Vencimiento:', fechaVencimiento || 'Todas'],
      ['Asesor:', asesor || 'Todos'],
      ['Unidad de Negocio:', unidadNegocio || 'Todas'],
      ['Centro de Costo:', centroCosto || 'Todos'],
      ['Estado:', estado || 'Todos'],
      ['Fecha Desde:', dateFrom || 'No especificada'],
      ['Fecha Hasta:', dateTo || 'No especificada']
    ];
    
    const metadataWorksheet = XLSX.utils.aoa_to_sheet(metadata);
    XLSX.utils.book_append_sheet(workbook, metadataWorksheet, 'Información');
    
    // Generar buffer del archivo Excel
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    // Configurar headers para descarga
    const filename = `Cotizaciones_Tienda_Fokuss_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', excelBuffer.length);
    
    // Enviar archivo
    res.send(excelBuffer);
    
  } catch (error) {
    console.error('Error exporting quotes:', error);
    res.status(500).json({ message: 'Error al exportar cotizaciones' });
  }
}
