import { query, default as pool } from '../config/db.js';
import XLSX from 'xlsx';
import puppeteer from 'puppeteer';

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
      estado,
      dateFrom,
      dateTo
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
    if (search && typeof search === 'string' && search.trim()) {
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
      // Soportar arreglo para multiselección
      if (Array.isArray(tipoInmueble) && tipoInmueble.length > 0) {
        const placeholders = tipoInmueble.map(() => '?').join(',');
        whereConditions.push(`quotes.tipo_inmueble_id IN (${placeholders})`);
        queryParams.push(...tipoInmueble);
      } else {
      whereConditions.push('quotes.tipo_inmueble_id = ?');
      queryParams.push(tipoInmueble);
      }
    }
    
    // Filtro por No. Cotización (busca por origin_quote o id)
    if (idCotizacion && idCotizacion.toString().trim()) {
      whereConditions.push('COALESCE(quotes.origin_quote, quotes.id) = ?');
      queryParams.push(idCotizacion.toString().trim());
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
    
    // Filtros de fecha de vencimiento (usando dateFrom y dateTo)
    if (dateFrom && dateFrom.trim()) {
      console.log('🔍 Debug - Processing dateFrom filter for fecha_vencimiento:', dateFrom);
      whereConditions.push('DATE(quotes.fecha_vencimiento) >= ?');
      queryParams.push(dateFrom.trim());
      console.log('🔍 Debug - dateFrom WHERE condition:', 'DATE(quotes.fecha_vencimiento) >= ?');
    }
    
    if (dateTo && dateTo.trim()) {
      console.log('🔍 Debug - Processing dateTo filter for fecha_vencimiento:', dateTo);
      whereConditions.push('DATE(quotes.fecha_vencimiento) <= ?');
      queryParams.push(dateTo.trim());
      console.log('🔍 Debug - dateTo WHERE condition:', 'DATE(quotes.fecha_vencimiento) <= ?');
    }
    
    console.log('🔍 Debug - Final whereConditions:', whereConditions);
    console.log('🔍 Debug - Final queryParams:', queryParams);
    
    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
    
    // VERSIÓN 2.0: Consulta principal con paginación optimizada
    // SOLO MUESTRA LA ÚLTIMA VERSIÓN DE CADA COTIZACIÓN
    const quotesQuery = `
      SELECT 
        quotes.id,
        COALESCE(quotes.origin_quote, quotes.id) as id_original,
        COALESCE(clients.nombre, 'Cliente no encontrado') as cliente,
        COALESCE(quotes.total, 0) as total,
        quotes.created_at,
        quotes.fecha_vencimiento,
        COALESCE(users.full_name, 'Usuario no encontrado') as asesor,
        quotes.unidad_negocio,
        COALESCE(cost_center.nombre, 'Sin centro de costo') as centro_costo,
        COALESCE(quote_status.estado, 'Sin estado') as estado,
        COALESCE(types_property.tipo_inmueble, 'Sin tipo') as tipo_inmueble,
        quotes.motivo_anulacion,
        quotes.version,
        quotes.origin_quote,
        quotes.converted_to_order
      FROM quotes
      LEFT JOIN clients ON clients.id = quotes.client_id
      LEFT JOIN users ON users.id = quotes.created_by
      LEFT JOIN cost_center ON cost_center.id = quotes.centro_costo
      LEFT JOIN quote_status ON quote_status.id = quotes.estado
      LEFT JOIN types_property ON types_property.id = quotes.tipo_inmueble_id
      WHERE quotes.id IN (
        SELECT q1.id
        FROM quotes q1
        LEFT JOIN quotes q2 ON (
          COALESCE(q1.origin_quote, q1.id) = COALESCE(q2.origin_quote, q2.id)
          AND q1.version < q2.version
        )
        WHERE q2.id IS NULL
      )
      ${whereConditions.length > 0 ? 'AND ' + whereConditions.join(' AND ') : ''}
      ORDER BY COALESCE(quotes.created_at, quotes.id) DESC, quotes.id DESC
      LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
    `;
    
    console.log('🔍 Debug - Final SQL Query:', quotesQuery);
    console.log('🔍 Debug - Final SQL Params:', queryParams);
    
    const quotes = await query(quotesQuery, queryParams);
    
    console.log('🔍 Debug - Query results (first 5 quotes):', quotes.slice(0, 5).map(q => ({
      id: q.id,
      cliente: q.cliente,
      fecha_vencimiento: q.fecha_vencimiento,
      created_at: q.created_at,
      estado: q.estado
    })));
    
    // Verificar si hay cotizaciones con estado 6 (Nueva)
    const cotizacionesEstado6 = quotes.filter(q => q.estado === 'Nueva' || q.estado === '6');
    if (cotizacionesEstado6.length > 0) {
      console.log('🔍 Debug - Cotizaciones con estado 6 encontradas:', cotizacionesEstado6.map(q => ({
        id: q.id,
        estado: q.estado,
        created_at: q.created_at
      })));
    } else {
      console.log('🔍 Debug - No se encontraron cotizaciones con estado 6');
    }
    
    // VERSIÓN 2.0: Consulta para contar total - SOLO CUENTA ÚLTIMAS VERSIONES
    const countQuery = `
      SELECT COUNT(*) as total
      FROM quotes
      LEFT JOIN clients ON clients.id = quotes.client_id
      LEFT JOIN users ON users.id = quotes.created_by
      LEFT JOIN cost_center ON cost_center.id = quotes.centro_costo
      LEFT JOIN quote_status ON quote_status.id = quotes.estado
      LEFT JOIN types_property ON types_property.id = quotes.tipo_inmueble_id
      WHERE quotes.id IN (
        SELECT q1.id
        FROM quotes q1
        LEFT JOIN quotes q2 ON (
          COALESCE(q1.origin_quote, q1.id) = COALESCE(q2.origin_quote, q2.id)
          AND q1.version < q2.version
        )
        WHERE q2.id IS NULL
      )
      ${whereConditions.length > 0 ? 'AND ' + whereConditions.join(' AND ') : ''}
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
      estado,
      dateFrom,
      dateTo
    } = req.query;
    
    // Construir condiciones WHERE para estadísticas
    let whereConditions = [];
    let queryParams = [];
    
    // Aplicar la misma búsqueda que en getQuotes
    if (search && typeof search === 'string' && search.trim()) {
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
      if (Array.isArray(tipoInmueble) && tipoInmueble.length > 0) {
        const placeholders = tipoInmueble.map(() => '?').join(',');
        whereConditions.push(`quotes.tipo_inmueble_id IN (${placeholders})`);
        queryParams.push(...tipoInmueble);
      } else {
      whereConditions.push('quotes.tipo_inmueble_id = ?');
      queryParams.push(tipoInmueble);
      }
    }
    
    // Filtro por No. Cotización (busca por origin_quote o id)
    if (idCotizacion && idCotizacion.toString().trim()) {
      whereConditions.push('COALESCE(quotes.origin_quote, quotes.id) = ?');
      queryParams.push(idCotizacion.toString().trim());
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
    
    // Filtros de fecha de vencimiento (usando dateFrom y dateTo)
    if (dateFrom && dateFrom.trim()) {
      console.log('🔍 Debug Stats - Processing dateFrom filter for fecha_vencimiento:', dateFrom);
      whereConditions.push('DATE(quotes.fecha_vencimiento) >= ?');
      queryParams.push(dateFrom.trim());
      console.log('🔍 Debug Stats - dateFrom WHERE condition:', 'DATE(quotes.fecha_vencimiento) >= ?');
    }
    
    if (dateTo && dateTo.trim()) {
      console.log('🔍 Debug Stats - Processing dateTo filter for fecha_vencimiento:', dateTo);
      whereConditions.push('DATE(quotes.fecha_vencimiento) <= ?');
      queryParams.push(dateTo.trim());
      console.log('🔍 Debug Stats - dateTo WHERE condition:', 'DATE(quotes.fecha_vencimiento) <= ?');
    }
    
    console.log('🔍 Debug Stats - Final whereConditions:', whereConditions);
    console.log('🔍 Debug Stats - Final queryParams:', queryParams);
    
    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
    
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN quotes.estado = 2 THEN 1 END) as convertidas,
        COUNT(CASE WHEN quotes.estado = 3 THEN 1 END) as enProceso,
        COUNT(CASE WHEN quotes.estado = 4 THEN 1 END) as anuladas,
        COUNT(CASE WHEN quotes.estado = 6 THEN 1 END) as nuevas,
        COALESCE(SUM(COALESCE(quotes.total, 0)), 0) as totalValor,
        COALESCE(SUM(CASE WHEN quotes.estado = 2 THEN COALESCE(quotes.total, 0) ELSE 0 END), 0) as convertidasValor,
        COALESCE(SUM(CASE WHEN quotes.estado = 3 THEN COALESCE(quotes.total, 0) ELSE 0 END), 0) as enProcesoValor,
        COALESCE(SUM(CASE WHEN quotes.estado = 4 THEN COALESCE(quotes.total, 0) ELSE 0 END), 0) as anuladasValor,
        COALESCE(SUM(CASE WHEN quotes.estado = 6 THEN COALESCE(quotes.total, 0) ELSE 0 END), 0) as nuevasValor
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

// Revertir anulación de cotización
export async function revertirAnulacion(req, res) {
  try {
    const { id } = req.params;
    
    // Verificar que la cotización existe y está anulada
    const checkQuery = `
      SELECT estado, motivo_anulacion 
      FROM quotes 
      WHERE id = ?
    `;
    
    const quotes = await query(checkQuery, [id]);
    
    if (quotes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cotización no encontrada'
      });
    }
    
    if (quotes[0].estado !== 4) {
      return res.status(400).json({
        success: false,
        message: 'Solo se pueden revertir cotizaciones anuladas'
      });
    }
    
    // Revertir al estado "Nueva" (6) y limpiar motivo de anulación
    const updateQuery = `
      UPDATE quotes 
      SET estado = 6, motivo_anulacion = NULL, updated_at = NOW()
      WHERE id = ?
    `;
    
    const result = await query(updateQuery, [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Error al revertir anulación'
      });
    }
    
    res.json({
      success: true,
      message: 'Anulación revertida exitosamente',
      data: {
        id: parseInt(id),
        estado: 6
      }
    });
    
  } catch (error) {
    console.error('Error revirtiendo anulación:', error);
    res.status(500).json({
      success: false,
      message: 'Error revirtiendo anulación',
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

// Obtener una cotización específica
export async function getQuote(req, res) {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID de cotización requerido'
      });
    }

    // Consulta que incluye información del cliente
    const quoteQuery = `
      SELECT 
        quotes.id,
        COALESCE(quotes.origin_quote, quotes.id) as id_original,
        quotes.version,
        quotes.origin_quote,
        quotes.client_id,
        quotes.fecha_vencimiento,
        quotes.unidad_negocio,
        quotes.tipo_referidos,
        quotes.centro_costo,
        quotes.forma_pago,
        quotes.tiempo_entrega,
        quotes.direccion_entrega,
        quotes.ciudad,
        quotes.tipo_inmueble_id,
        quotes.descuento,
        quotes.descuento_value,
        quotes.nota_despacho,
        quotes.subtotal,
        quotes.flete,
        quotes.subtotal_con_descuento,
        quotes.iva,
        quotes.total,
        quotes.estado,
        quotes.converted_to_order,
        quotes.referido,
        quotes.created_at,
        quotes.updated_at,
        quotes.created_by,
        clients.nombre as cliente_nombre
      FROM quotes
      LEFT JOIN clients ON quotes.client_id = clients.id
      WHERE quotes.id = ?
    `;

    const quotes = await query(quoteQuery, [id]);
    
    if (quotes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cotización no encontrada'
      });
    }


    res.json({
      success: true,
      data: quotes[0]
    });
    
  } catch (error) {
    console.error('Error obteniendo cotización:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo cotización',
      error: error.message
    });
  }
}

// Obtener productos de una cotización específica
export async function getQuoteProducts(req, res) {
  try {
    const { id } = req.params;
    console.log(`🔍 [PRODUCTOS] Iniciando consulta para cotización ${id}`);
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID de cotización requerido'
      });
    }

    // Determinar grupo de versiones (origin_quote o el mismo id)
    const quoteRow = await query('SELECT id, origin_quote, version FROM quotes WHERE id = ?', [id]);
    if (!quoteRow || quoteRow.length === 0) {
      return res.status(404).json({ success: false, message: 'Cotización no encontrada' });
    }
    console.log(`📊 [PRODUCTOS] Datos de cotización ${id}:`, quoteRow[0]);
    
    const groupId = quoteRow[0].origin_quote || quoteRow[0].id;
    console.log(`📊 [PRODUCTOS] Grupo de cotización: ${groupId}`);

    // Obtener la última versión dentro del grupo
    const latestRows = await query(
      `SELECT id, version FROM quotes 
       WHERE COALESCE(origin_quote, id) = ?
       ORDER BY version DESC, id DESC
       LIMIT 1`,
      [groupId]
    );
    console.log(`📊 [PRODUCTOS] Última versión del grupo:`, latestRows[0]);
    
    const latestId = latestRows && latestRows.length > 0 ? latestRows[0].id : id;
    console.log(`📊 [PRODUCTOS] Usando ID ${latestId} (versión ${latestRows[0]?.version || 'N/A'})`);

    // Cada versión tiene sus propios productos en model_has_products
    // Versión 1 (4762): origin_quote = null, productos en model_id = 4762
    // Versión 2 (4763): origin_quote = 4762, productos en model_id = 4763
    const targetId = id; // Siempre usar el ID de la versión solicitada
    
    // Verificar si existen registros en model_has_products para esta versión específica
    const checkModelHasProducts = `
      SELECT COUNT(*) as count
      FROM model_has_products 
      WHERE model_id = ? 
        AND model_type = 'App\\Models\\Quote\\Quote'
        AND deleted_at IS NULL
    `;
    const modelCount = await query(checkModelHasProducts, [targetId]);
    console.log(`📊 [PRODUCTOS] Registros en model_has_products para versión ${targetId}: ${modelCount[0].count}`);

    // Consulta base de productos - usar la versión específica solicitada
      const productsQuery = `
        SELECT 
        mhp.id,
        mhp.product_id,
        mhp.componente,
        mhp.espacio_id,
        mhp.codigo_producto,
        mhp.descripcion_producto,
        mhp.observaciones,
        mhp.cantidad,
        mhp.precio,
        mhp.descuento,
        mhp.valor_descuento,
        mhp.codigo_grupo,
        mhp.grupo,
        mhp.posicion,
        s.espacio as espacio_nombre
      FROM model_has_products mhp
      LEFT JOIN spaces s ON s.id = mhp.espacio_id
      WHERE mhp.model_id = ?
        AND mhp.model_type = 'App\\\\Models\\\\Quote\\\\Quote'
        AND mhp.deleted_at IS NULL
      ORDER BY 
        COALESCE(mhp.espacio_id, 999999) ASC,
        COALESCE(mhp.posicion, 999999) ASC,
        CASE WHEN mhp.componente IS NULL THEN 0 ELSE 1 END,
        mhp.id ASC
    `;

    console.log(`🔁 [PRODUCTOS] Consultando model_has_products para versión específica: ${targetId}`);
    console.log(`🔁 [PRODUCTOS] Query ejecutada:`, productsQuery.replace(/\s+/g, ' ').trim());
    console.log(`🔁 [PRODUCTOS] Parámetros: [${targetId}]`);
    let products = await query(productsQuery, [targetId]);
    console.log(`🔁 [PRODUCTOS] Resultado model_has_products: ${products ? products.length : 0} registros`);
    if (products && products.length > 0) {
      console.log(`🔁 [PRODUCTOS] Primer producto encontrado:`, products[0]);
    }

    // Si aún no hay productos en model_has_products, intentar con cualquier versión del grupo que tenga productos
    if (!products || products.length === 0) {
      console.log(`🔁 [PRODUCTOS] No hay productos en model_has_products, buscando en otras versiones del grupo...`);
      const anyWithProducts = await query(
        `SELECT q.id, q.version
         FROM quotes q
         JOIN model_has_products mhp ON mhp.model_id = q.id AND mhp.model_type = 'App\\Models\\Quote\\Quote' AND mhp.deleted_at IS NULL
         WHERE COALESCE(q.origin_quote, q.id) = ?
         GROUP BY q.id
         ORDER BY q.version DESC, q.id DESC
         LIMIT 1`,
        [groupId]
      );
      console.log(`🔁 [PRODUCTOS] Versiones con productos en model_has_products:`, anyWithProducts);
      
      if (anyWithProducts && anyWithProducts.length > 0) {
        const fallbackId = anyWithProducts[0].id;
        console.log(`🔁 [PRODUCTOS] Fallback: usando versión ${fallbackId} (v${anyWithProducts[0].version}) que tiene productos en model_has_products`);
        products = await query(productsQuery, [fallbackId]);
        console.log(`🔁 [PRODUCTOS] Resultado fallback model_has_products: ${products ? products.length : 0} registros`);
      }
    }

    // Nota: products_quotes fue deprecada. Si no hay productos en model_has_products,
    // devolvemos lista vacía y dejamos visible en logs el conteo 0.
    
    console.log(`🔍 [PRODUCTOS] Total productos encontrados para cotización ${id}: ${products ? products.length : 0}`);
    
    // Organizar productos agrupados por espacio
    // Padre: componente IS NULL
    // Hijo: componente IS NOT NULL (contiene el product_id del padre)
    const parentProducts = products.filter(p => p.componente === null);
    const childProducts = products.filter(p => p.componente !== null);

    console.log(`📊 [PRODUCTOS] Productos separados: ${parentProducts.length} padres, ${childProducts.length} hijos`);

    // Crear mapa de hijos por componente (que es el product_id del padre)
    const childrenMap = new Map();
    childProducts.forEach(child => {
      const parentKey = child.componente; // componente contiene el product_id del padre
      if (!childrenMap.has(parentKey)) {
        childrenMap.set(parentKey, []);
      }
      childrenMap.get(parentKey).push(child);
    });
    
    // Agrupar productos padre por espacio
    const espaciosMap = new Map();
    parentProducts.forEach(parent => {
      const espacioId = parent.espacio_id;
      const espacioNombre = parent.espacio_nombre || 'Sin espacio';
      
      if (!espaciosMap.has(espacioId)) {
        espaciosMap.set(espacioId, {
          espacio_id: espacioId,
          espacio_nombre: espacioNombre,
          productos: []
        });
      }
      
      const productData = {
        id: parent.id,
        product_id: parent.product_id,
        espacio_id: parent.espacio_id,
        espacio: parent.espacio_nombre,
        codigo: parent.codigo_producto,
        descripcion: parent.descripcion_producto,
        nota: parent.observaciones,
        cantidad: parent.cantidad,
        precio: parent.precio,
        descuento: parent.descuento, // Ya viene como porcentaje (10 = 10%)
        valor_descuento: parent.valor_descuento, // Ya calculado correctamente en BD
        codigo_grupo: parent.codigo_grupo,
        grupo: parent.grupo,
        posicion: parent.posicion,
        ka_nl_articulo: parent.product_id, // Para compatibilidad
        componentes: []
      };
      
      // Buscar componentes hijos de este padre
      const hijos = childrenMap.get(parent.product_id) || [];
      
      if (hijos.length > 0) {
        productData.componentes = hijos.map(child => ({
          id: child.id,
          product_id: child.product_id,
          espacio_id: child.espacio_id,
          espacio: child.espacio_nombre,
          codigo: child.codigo_producto,
          descripcion: child.descripcion_producto,
          nota: child.observaciones,
          cantidad: child.cantidad,
          precio: child.precio,
          descuento: child.descuento, // Ya viene como porcentaje (10 = 10%)
          valor_descuento: child.valor_descuento, // Ya calculado correctamente en BD
          codigo_grupo: child.codigo_grupo,
          grupo: child.grupo,
          posicion: child.posicion,
          ka_nl_articulo: child.product_id // Para compatibilidad
        }));
      }
      
      // Agregar el producto al espacio correspondiente
      espaciosMap.get(espacioId).productos.push(productData);
    });
    
    // Convertir el mapa de espacios a array y ordenar por espacio_id
    const organizedProducts = Array.from(espaciosMap.values())
      .sort((a, b) => {
        // Ordenar por espacio_id, poniendo NULL al final
        if (a.espacio_id === null && b.espacio_id === null) return 0;
        if (a.espacio_id === null) return 1;
        if (b.espacio_id === null) return -1;
        return a.espacio_id - b.espacio_id;
      })
      .map(espacio => ({
        ...espacio,
        productos: espacio.productos.sort((a, b) => {
          // Ordenar productos dentro del espacio por posición
          const posA = a.posicion || 999999;
          const posB = b.posicion || 999999;
          return posA - posB;
        })
      }));
    
    console.log(`📊 [PRODUCTOS] Productos organizados: {
      totalProductos: ${products ? products.length : 0},
      productosPadre: ${parentProducts.length},
      productosHijo: ${childProducts.length},
      espacios: ${organizedProducts.length}
    }`);
    
    // Log detallado de espacios
    organizedProducts.forEach(espacio => {
      console.log(`📦 Espacio "${espacio.espacio_nombre}" (ID: ${espacio.espacio_id}): ${espacio.productos.length} productos`);
    });
    
    
    res.json({
      success: true,
      data: organizedProducts
    });
    
  } catch (error) {
    console.error('❌ [PRODUCTOS] Error obteniendo productos de cotización:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo productos de cotización',
      error: error.message
    });
  }
}

// Crear nueva cotización
export async function createQuote(req, res) {
  try {
    console.log('🚀 VERSIÓN 2.0 - Controlador actualizado - Iniciando creación de cotización');
    console.log('🔍 Debug - Datos recibidos para crear cotización:', JSON.stringify(req.body, null, 2));
    console.log('🔍 Debug - Usuario autenticado:', req.user?.id);
    console.log('🔍 Debug - forma_pago recibido:', req.body.forma_pago, 'tipo:', typeof req.body.forma_pago);
    console.log('🔍 Debug - referido recibido:', req.body.referido, 'tipo:', typeof req.body.referido);
    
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
      nota_despacho,
      converted_to_order = 0, // Valor por defecto
      products = [], // Array de productos
      financialData = {} // Datos financieros del frontend
    } = req.body;

    // Validar y convertir ciudad a dane_code si viene como nombre
    let ciudadDaneCode = ciudad_entrega;
    if (ciudad_entrega && isNaN(ciudad_entrega)) {
      // Si ciudad_entrega es un nombre (string no numérico), buscar el dane_code
      const cityResult = await query('SELECT dane_code FROM cities WHERE name = ? LIMIT 1', [ciudad_entrega]);
      if (cityResult && cityResult.length > 0) {
        ciudadDaneCode = cityResult[0].dane_code;
        console.log('🌆 Ciudad convertida:', ciudad_entrega, '→', ciudadDaneCode);
      } else {
        console.log('⚠️ Ciudad no encontrada en la tabla cities:', ciudad_entrega);
      }
    }

    // Validaciones básicas
    console.log('🔍 Debug - Iniciando validaciones...');
    
    if (!client_id) {
      console.log('❌ Error: client_id faltante');
      return res.status(400).json({
        success: false,
        message: 'El cliente es requerido'
      });
    }

    if (!fecha_vencimiento) {
      console.log('❌ Error: fecha_vencimiento faltante');
      return res.status(400).json({
        success: false,
        message: 'La fecha de vencimiento es requerida'
      });
    }

    if (!unidad_negocio) {
      console.log('❌ Error: unidad_negocio faltante');
      return res.status(400).json({
        success: false,
        message: 'La unidad de negocio es requerida'
      });
    }

    if (!centro_costo) {
      console.log('❌ Error: centro_costo faltante');
      return res.status(400).json({
        success: false,
        message: 'El centro de costos es requerido'
      });
    }

    if (!forma_pago) {
      console.log('❌ Error: forma_pago faltante');
      return res.status(400).json({
        success: false,
        message: 'La forma de pago es requerida'
      });
    }

    if (!tiempo_entrega || tiempo_entrega < 1 || tiempo_entrega > 30) {
      console.log('❌ Error: tiempo_entrega inválido:', tiempo_entrega);
      return res.status(400).json({
        success: false,
        message: 'El tiempo de entrega debe ser entre 1 y 30 días'
      });
    }

    if (!direccion_entrega) {
      console.log('❌ Error: direccion_entrega faltante');
      return res.status(400).json({
        success: false,
        message: 'La dirección de entrega es requerida'
      });
    }

    if (!ciudad_entrega) {
      console.log('❌ Error: ciudad_entrega faltante');
      return res.status(400).json({
        success: false,
        message: 'La ciudad de entrega es requerida'
      });
    }

    if (!tipo_inmueble) {
      console.log('❌ Error: tipo_inmueble faltante');
      return res.status(400).json({
        success: false,
        message: 'El tipo de inmueble es requerido'
      });
    }

    // Validar que haya al menos un producto
    console.log('🔍 Debug - Validando productos:', products?.length || 0);
    if (!products || products.length === 0) {
      console.log('❌ Error: No hay productos en la cotización');
      return res.status(400).json({
        success: false,
        message: 'Debe agregar al menos un producto a la cotización'
      });
    }

    // Validar estructura de productos
    console.log('🔍 Debug - Validando estructura de productos...');
    for (const product of products) {
      console.log('🔍 Debug - Producto:', {
        codigo: product.codigo,
        descripcion: product.descripcion,
        cantidad: product.cantidad,
        precio: product.precio
      });
      
      if (!product.codigo || !product.descripcion || !product.cantidad || !product.precio) {
        console.log('❌ Error: Producto con campos faltantes:', product);
        return res.status(400).json({
          success: false,
          message: 'Cada producto debe tener código, nombre, cantidad y precio unitario'
        });
      }
    }

    // Calcular total de la cotización
    const total = products.reduce((sum, product) => {
      const productTotal = parseFloat(product.cantidad) * parseFloat(product.precio);
      return sum + productTotal;
    }, 0);

    // Iniciar transacción
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Calcular valores financieros
      const subtotal = products.reduce((sum, product) => {
        const productTotal = parseFloat(product.cantidad) * parseFloat(product.precio);
        return sum + productTotal;
      }, 0);

      // NUEVO: Calcular descuento total sumando los descuentos de cada producto
      const descuentoCalculadoDesdeProductos = products.reduce((sum, product) => {
        const precioOriginal = parseFloat(product.precio) * parseFloat(product.cantidad);
        const descuentoProducto = precioOriginal * (parseFloat(product.descuento) || 0);
        console.log(`🔍 Producto ${product.product_code}: precio=${product.precio}, cantidad=${product.cantidad}, descuento%=${product.descuento}, descuento$=${descuentoProducto}`);
        return sum + descuentoProducto;
      }, 0);

      const flete = parseFloat(financialData.flete) || 0;
      // descuentoValue = valor en dinero del descuento (redondear a 2 decimales)
      const descuentoValue = Math.round(descuentoCalculadoDesdeProductos * 100) / 100;
      // descuentoPorcentaje = porcentaje del descuento (redondear a 3 decimales: 0.037 para 3.7%)
      const descuentoPorcentaje = subtotal > 0 ? Math.round((descuentoValue / subtotal) * 1000) / 1000 : 0;
      
      console.log('🔍 Debug Create - Subtotal:', subtotal);
      console.log('🔍 Debug Create - Descuento $ (valor):', descuentoValue);
      console.log('🔍 Debug Create - Descuento % (porcentaje con 3 decimales):', descuentoPorcentaje);
      
      // Redondear subtotalConDescuento a 2 decimales
      const subtotalConDescuento = Math.round((subtotal - descuentoValue) * 100) / 100;
      // Calcular IVA correctamente: (subtotal - descuento + flete) * 0.19 (redondear a 2 decimales)
      const iva = Math.round((subtotalConDescuento + flete) * 0.19 * 100) / 100;
      // Redondear total a 2 decimales
      const totalFinal = Math.round((subtotalConDescuento + flete + iva) * 100) / 100;
      
      console.log('🔍 Debug Create - Subtotal con descuento:', subtotalConDescuento);
      console.log('🔍 Debug Create - IVA calculado:', iva);
      console.log('🔍 Debug Create - Total final:', totalFinal);

      // Validar que los valores sean números válidos
      if (isNaN(subtotal) || isNaN(flete) || isNaN(descuentoValue) || isNaN(iva) || isNaN(totalFinal)) {
        throw new Error('Valores financieros inválidos');
      }

      console.log('🔍 Debug - Cálculos financieros:', {
        subtotal,
        flete,
        descuentoValue,
        subtotalConDescuento,
        iva,
        totalFinal
      });

      // Usar estado 6 para cotizaciones nuevas (la columna es INT, referencia a quote_status)
      const estadoValue = 6; // ID 6 = 'Nueva' en quote_status
      console.log('🔍 Debug - Usando estado: 6 (Nueva)');

      // Insertar nueva cotización - Solo campos requeridos
      // VERSIÓN 1.0: Incluye version = 1 y origin_quote = NULL para versionamiento
      const insertQuery = `
        INSERT INTO quotes (
          client_id,
          fecha_vencimiento,
          unidad_negocio,
          tipo_referidos,
          centro_costo,
          forma_pago,
          tiempo_entrega,
          direccion_entrega,
          ciudad,
          tipo_inmueble_id,
          descuento,
          descuento_value,
          nota_despacho,
          subtotal,
          flete,
          subtotal_con_descuento,
          iva,
          total,
          estado,
          converted_to_order,
          referido,
          version,
          origin_quote,
          created_by,
          updated_by,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;

      // Convertir centro_costo a string si es necesario
      const centroCostoStr = centro_costo ? centro_costo.toString() : null;
      
      // Usar forma_pago ID directamente (la columna es INT, no ENUM)
      const formaPagoId = forma_pago !== null && forma_pago !== undefined ? parseInt(forma_pago) : 1; // Valor por defecto: ID 1 (CONTADO)
      console.log('🔍 Debug - forma_pago ID recibido:', forma_pago, 'tipo:', typeof forma_pago);
      console.log('🔍 Debug - forma_pago ID procesado:', formaPagoId, 'tipo:', typeof formaPagoId);
      console.log('🔍 Debug - tipo_referidos recibido:', tipo_referidos, 'tipo:', typeof tipo_referidos);
      console.log('🔍 Debug - referido procesado:', referido, 'tipo:', typeof referido);
      // Logs de debug removidos para mejorar rendimiento

      const insertParams = [
        client_id,                    // 1
        fecha_vencimiento,           // 2
        unidad_negocio,              // 3
        tipo_referidos || null,      // 4 tipo_referidos
        centroCostoStr,              // 5
        formaPagoId,                 // 6
        tiempo_entrega,              // 7
        direccion_entrega,           // 8
        ciudadDaneCode,              // 9 - Usar dane_code en lugar del nombre
        tipo_inmueble,               // 10
        descuentoPorcentaje,         // 11 - PORCENTAJE del descuento (ej: 0.05 para 5%)
        descuentoValue,              // 12 - VALOR EN DINERO del descuento
        nota_despacho || null,       // 13
        subtotal,                    // 14
        flete,                       // 15
        subtotalConDescuento,        // 16
        iva,                         // 17
        totalFinal,                  // 18
        estadoValue,                 // 19
        converted_to_order,          // 20
        referido || null,            // 21 referido
        1,                           // 22 version (siempre 1 para nueva cotización)
        null,                        // 23 origin_quote (NULL para versión original)
        req.user.id,                 // 24 created_by
        req.user.id                  // 25 updated_by
      ];

      console.log('🔍 Debug - Parámetros de inserción:', insertParams);
      console.log('🔍 Debug - Verificando undefined values:');
      insertParams.forEach((param, index) => {
        if (param === undefined) {
          console.log(`❌ Parámetro ${index} es undefined:`, param);
        } else {
          console.log(`✅ Parámetro ${index} OK:`, param);
        }
      });

      // Debug específico para campos financieros removido para mejorar rendimiento
      
      // Debug adicional removido para mejorar rendimiento

      console.log('🔍 Debug - Ejecutando primer INSERT en quotes...');
      console.log('🔍 Debug - Query SQL:', insertQuery);
      console.log('🔍 Debug - Parámetros:', insertParams);
      
      const results = await connection.execute(insertQuery, insertParams);
      
      console.log('🔍 Debug - Resultado del primer INSERT:', results);
      console.log('🔍 Debug - results[0]:', results[0]);
      console.log('🔍 Debug - results[0].insertId:', results[0].insertId);
      console.log('🔍 Debug - results[0].affectedRows:', results[0].affectedRows);
      
      const quoteId = results[0].insertId;
      
      console.log('🔍 Debug - quoteId capturado:', quoteId);
      console.log('🔍 Debug - Tipo de quoteId:', typeof quoteId);
      console.log('✅ QuoteId capturado correctamente:', quoteId);
      
      if (!quoteId) {
        console.log('❌ ERROR: quoteId es undefined o null');
        throw new Error('No se pudo obtener el ID de la cotización creada');
      }

      // NUEVO: Insertar productos en model_has_products
      if (products && products.length > 0) {
        console.log('📦 Insertando productos en model_has_products...');
        console.log('🔍 LOG DETALLADO - Productos recibidos:', JSON.stringify(products, null, 2));
        
        const productInsertQuery = `
          INSERT INTO model_has_products (
            model_id,
            model_type,
            product_id,
            componente,
            espacio_id,
            codigo_producto,
            descripcion_producto,
            observaciones,
            cantidad,
            precio,
            descuento,
            valor_descuento,
            codigo_grupo,
            grupo,
            posicion,
            deleted_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
        `;

        // Crear un mapa para rastrear posiciones por espacio
        const posicionesPorEspacio = new Map();

        for (const product of products) {
          // Calcular valor_descuento para el producto padre
          const precioProducto = parseFloat(product.price || product.precio);
          const cantidadProducto = parseFloat(product.quantity || product.cantidad);
          const descuentoProducto = parseFloat(product.discount || product.descuento) || 0;
          const valorDescuentoProducto = Math.round(descuentoProducto * precioProducto * cantidadProducto * 100) / 100;
          
          console.log(`📦 Insertando producto padre: ${product.product_code || product.codigo} - ${product.product_description || product.descripcion}`);
          console.log('🔍 LOG DETALLADO - Producto padre recibido:', {
            codigo: product.product_code || product.codigo,
            descripcion: product.product_description || product.descripcion,
            ka_nl_articulo: product.ka_nl_articulo,
            espacio_id: product.espacio_id,
            componentes: product.componentes ? product.componentes.length : 0
          });
          
          // Calcular posición para este espacio
          const espacioId = product.espacio_id || null;
          const posicionActual = (posicionesPorEspacio.get(espacioId) || 0) + 1;
          posicionesPorEspacio.set(espacioId, posicionActual);
          
          // Guardar producto padre
          // product_id: Para padres, usar ka_nl_articulo del SAG (NO concatenar)
          const productIdPadre = product.ka_nl_articulo;
          
          console.log('🔍 LOG DETALLADO - Valores para INSERT producto padre:', {
            model_id: quoteId,
            model_type: 'App\\Models\\Quote\\Quote',
            product_id: productIdPadre,
            componente: null,
            espacio_id: product.espacio_id || null,
            codigo_producto: product.product_code || product.codigo,
            descripcion_producto: product.product_description || product.descripcion,
            observaciones: product.observations || product.nota || null,
            cantidad: cantidadProducto,
            precio: precioProducto,
            descuento: descuentoProducto,
            valor_descuento: valorDescuentoProducto,
            codigo_grupo: product.codigo_grupo,
            grupo: product.grupo,
            posicion: product.position || posicionActual
          });
          
          const [parentResult] = await connection.execute(productInsertQuery, [
            quoteId,                              // model_id
            'App\\Models\\Quote\\Quote',          // model_type
            productIdPadre,                       // product_id (ka_nl_articulo del SAG)
            null,                                 // componente (NULL para padres)
            product.espacio_id || null,           // espacio_id (spaces.id)
            product.product_code || product.codigo, // codigo_producto
            product.product_description || product.descripcion, // descripcion_producto
            product.observations || product.nota || null, // observaciones
            cantidadProducto,                     // cantidad
            precioProducto,                       // precio
            descuentoProducto,                    // descuento (porcentaje)
            valorDescuentoProducto,               // valor_descuento (en pesos)
            product.codigo_grupo || null,         // codigo_grupo
            product.grupo || null,                // grupo
            product.position || posicionActual    // posicion
          ]);

          // Guardar componentes hijos si existen
          if (product.componentes && product.componentes.length > 0) {
            console.log(`📦 Insertando ${product.componentes.length} componentes hijos`);
            
            for (const componente of product.componentes) {
              const precioComponente = parseFloat(componente.precio);
              const cantidadComponente = parseFloat(componente.cantidad);
              const descuentoComponente = parseFloat(componente.descuento) || 0;
              const valorDescuentoComponente = Math.round(descuentoComponente * precioComponente * cantidadComponente * 100) / 100;
              
              console.log('🔍 LOG DETALLADO - Componente hijo recibido:', {
                codigo: componente.codigo,
                descripcion: componente.descripcion,
                ka_nl_articulo: componente.ka_nl_articulo,
                codigo_grupo: componente.codigo_grupo,
                grupo: componente.grupo
              });
              
              // product_id para hijos: concatenar ka_nl_articulo del padre + hijo
              const hijoKaNlArticulo = componente.ka_nl_articulo;
              const productIdHijo = productIdPadre ? `${productIdPadre}${hijoKaNlArticulo}` : hijoKaNlArticulo;
              
              console.log('🔍 LOG DETALLADO - Valores para INSERT componente hijo:', {
                model_id: quoteId,
                model_type: 'App\\Models\\Quote\\Quote',
                product_id: productIdHijo,
                componente: productIdPadre,
                espacio_id: null,
                codigo_producto: componente.codigo,
                descripcion_producto: componente.descripcion,
                observaciones: componente.nota || null,
                cantidad: cantidadComponente,
                precio: precioComponente,
                descuento: descuentoComponente,
                valor_descuento: valorDescuentoComponente,
                codigo_grupo: componente.codigo_grupo,
                grupo: componente.grupo,
                posicion: product.position || posicionActual
              });
              
              await connection.execute(productInsertQuery, [
                quoteId,                              // model_id
                'App\\Models\\Quote\\Quote',          // model_type
                productIdHijo,                        // product_id (concatenado padre+hijo)
                productIdPadre,                       // componente (ka_nl_articulo del padre)
                null,                                 // espacio_id (NULL para componentes hijos)
                componente.codigo,                    // codigo_producto
                componente.descripcion,               // descripcion_producto
                componente.nota || null,              // observaciones
                cantidadComponente,                   // cantidad
                precioComponente,                     // precio
                descuentoComponente,                  // descuento
                valorDescuentoComponente,             // valor_descuento
                componente.codigo_grupo || null,      // codigo_grupo
                componente.grupo || null,             // grupo
                product.position || posicionActual    // posicion (heredar del padre)
              ]);
            }
          }
        }
        
        console.log('✅ Productos insertados en model_has_products');
        console.log('🔍 LOG FINAL - Total productos procesados:', products.length);
      }

      // Confirmar transacción
      await connection.commit();
      
      console.log('✅ Transacción confirmada exitosamente');
      console.log('✅ Cotización creada con ID:', quoteId);
      console.log('✅ Estado asignado:', estadoValue);

      res.json({
        success: true,
        message: 'Cotización creada exitosamente',
        data: {
          id: quoteId,
          client_id,
          fecha_vencimiento,
          unidad_negocio,
          subtotal,
          flete,
          descuentoValue,
          subtotalConDescuento,
          iva,
          total: totalFinal,
          estado: estadoValue,
          products_count: products.length
        }
      });

    } catch (error) {
      // Revertir transacción en caso de error
      await connection.rollback();
      throw error;
    } finally {
      // Liberar la conexión
      connection.release();
    }

  } catch (error) {
    console.error('Error creando cotización:', error);
    res.status(500).json({
      success: false,
      message: 'Error creando cotización',
      error: error.message
    });
  }
}

// Actualizar cotización existente - CON SISTEMA DE VERSIONAMIENTO
// Cada actualización crea una nueva versión de la cotización
export async function updateQuote(req, res) {
  try {
    console.log('🔄 VERSIÓN 2.0 - Iniciando actualización de cotización CON VERSIONAMIENTO');
    console.log('🔍 Debug - ID de cotización:', req.params.id);
    console.log('🔍 Debug - Datos recibidos:', JSON.stringify(req.body, null, 2));
    console.log('🔍 Debug - forma_pago recibido:', req.body.forma_pago, 'tipo:', typeof req.body.forma_pago);
    
    const { id } = req.params;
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
      nota_despacho,
      converted_to_order = 0,
      products = [],
      financialData = {}
    } = req.body;

    // Validar y convertir ciudad a dane_code si viene como nombre
    let ciudadDaneCode = ciudad_entrega;
    if (ciudad_entrega && isNaN(ciudad_entrega)) {
      // Si ciudad_entrega es un nombre (string no numérico), buscar el dane_code
      const cityResult = await query('SELECT dane_code FROM cities WHERE name = ? LIMIT 1', [ciudad_entrega]);
      if (cityResult && cityResult.length > 0) {
        ciudadDaneCode = cityResult[0].dane_code;
        console.log('🌆 Ciudad convertida en UPDATE:', ciudad_entrega, '→', ciudadDaneCode);
      } else {
        console.log('⚠️ Ciudad no encontrada en la tabla cities:', ciudad_entrega);
      }
    }

    // Validaciones básicas
    if (!client_id) {
      return res.status(400).json({
        success: false,
        message: 'El cliente es requerido'
      });
    }

    if (!products || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Debe agregar al menos un producto a la cotización'
      });
    }

    // Calcular valores financieros
    const subtotal = products.reduce((sum, product) => {
      const productTotal = parseFloat(product.cantidad) * parseFloat(product.precio);
      return sum + productTotal;
    }, 0);

    // NUEVO: Calcular descuento total sumando los descuentos de cada producto
    const descuentoCalculadoDesdeProductos = products.reduce((sum, product) => {
      const precioOriginal = parseFloat(product.precio) * parseFloat(product.cantidad);
      const descuentoProducto = precioOriginal * (parseFloat(product.descuento) || 0);
      console.log(`🔍 Producto ${product.product_code}: precio=${product.precio}, cantidad=${product.cantidad}, descuento%=${product.descuento}, descuento$=${descuentoProducto}`);
      return sum + descuentoProducto;
    }, 0);

    const flete = parseFloat(financialData.flete) || 0;
    // descuentoValue = valor en dinero del descuento (redondear a 2 decimales)
    const descuentoValue = Math.round(descuentoCalculadoDesdeProductos * 100) / 100;
    // descuentoPorcentaje = porcentaje del descuento (redondear a 3 decimales: 0.037 para 3.7%)
    const descuentoPorcentaje = subtotal > 0 ? Math.round((descuentoValue / subtotal) * 1000) / 1000 : 0;
    
    console.log('🔍 Debug Update - Subtotal:', subtotal);
    console.log('🔍 Debug Update - Descuento $ (valor):', descuentoValue);
    console.log('🔍 Debug Update - Descuento % (porcentaje con 3 decimales):', descuentoPorcentaje);
    
    // Redondear subtotalConDescuento a 2 decimales
    const subtotalConDescuento = Math.round((subtotal - descuentoValue) * 100) / 100;
    // Calcular IVA correctamente: (subtotal - descuento + flete) * 0.19 (redondear a 2 decimales)
    const iva = Math.round((subtotalConDescuento + flete) * 0.19 * 100) / 100;
    // Redondear total a 2 decimales
    const totalFinal = Math.round((subtotalConDescuento + flete + iva) * 100) / 100;
    
    console.log('🔍 Debug Update - Subtotal con descuento:', subtotalConDescuento);
    console.log('🔍 Debug Update - IVA calculado:', iva);
    console.log('🔍 Debug Update - Total final:', totalFinal);

    // Validar que los valores sean números válidos
    if (isNaN(subtotal) || isNaN(flete) || isNaN(descuentoValue) || isNaN(iva) || isNaN(totalFinal)) {
      return res.status(400).json({
        success: false,
        message: 'Valores financieros inválidos'
      });
    }

    console.log('🔍 Debug - Cálculos financieros:', {
      subtotal,
      flete,
      descuentoValue,
      subtotalConDescuento,
      iva,
      totalFinal
    });

    // Usar estado 6 para cotizaciones nuevas (la columna es INT, referencia a quote_status)
    // IMPORTANTE: El estado siempre debe permanecer como 'Nueva' (6) incluso al editar
    const estadoValue = 6; // ID 6 = 'Nueva' en quote_status
    console.log('🔍 Debug - Usando estado: 6 (Nueva) - El estado permanece como Nueva al editar');

    // Iniciar transacción
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      console.log('📝 PASO 1: Obtener datos de la cotización actual');
      // Obtener la cotización actual para determinar versión y origin
      const [currentQuote] = await connection.execute(
        'SELECT version, origin_quote, id FROM quotes WHERE id = ?',
        [id]
      );
      
      if (!currentQuote || currentQuote.length === 0) {
        throw new Error('Cotización no encontrada');
      }
      
      const currentVersion = currentQuote[0].version || 1;
      const originQuoteId = currentQuote[0].origin_quote || currentQuote[0].id;
      const newVersion = currentVersion + 1;
      
      console.log('📊 Datos de versión:');
      console.log('  - Cotización actual ID:', id);
      console.log('  - Versión actual:', currentVersion);
      console.log('  - Origin Quote ID:', originQuoteId);
      console.log('  - Nueva versión a crear:', newVersion);
      
      // Convertir centro_costo a string si es necesario
      const centroCostoStr = centro_costo ? centro_costo.toString() : null;
      
      // Usar forma_pago ID directamente (la columna es INT, no ENUM)
      const formaPagoId = forma_pago !== null && forma_pago !== undefined ? parseInt(forma_pago) : 1;
      console.log('🔍 Debug Update - forma_pago ID recibido:', forma_pago, 'procesado a:', formaPagoId);

      console.log('📝 PASO 2: Crear nueva versión de la cotización');
      // CREAR NUEVA COTIZACIÓN (nueva versión) en lugar de actualizar
      const insertQuery = `
        INSERT INTO quotes (
          client_id,
          fecha_vencimiento,
          unidad_negocio,
          tipo_referidos,
          centro_costo,
          forma_pago,
          tiempo_entrega,
          direccion_entrega,
          ciudad,
          tipo_inmueble_id,
          descuento,
          descuento_value,
          nota_despacho,
          subtotal,
          flete,
          subtotal_con_descuento,
          iva,
          total,
          estado,
          converted_to_order,
          referido,
          version,
          origin_quote,
          created_by,
          updated_by,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;

      const insertParams = [
        client_id,
        fecha_vencimiento,
        unidad_negocio,
        tipo_referidos || null,
        centroCostoStr,
        formaPagoId,
        tiempo_entrega,
        direccion_entrega,
        ciudadDaneCode,              // Usar dane_code en lugar del nombre
        tipo_inmueble,
        descuentoPorcentaje,
        descuentoValue,
        nota_despacho || null,
        subtotal,
        flete,
        subtotalConDescuento,
        iva,
        totalFinal,
        estadoValue,
        converted_to_order,
        referido || null,
        newVersion,           // Nueva versión
        originQuoteId,        // Siempre apunta a la versión 1 original
        req.user.id,
        req.user.id
      ];

      console.log('🔍 Debug - Ejecutando INSERT de nueva versión...');
      console.log('🔍 Debug - Parámetros:', insertParams);
      
      const [insertResult] = await connection.execute(insertQuery, insertParams);
      const newQuoteId = insertResult.insertId;
      
      console.log('✅ Nueva cotización creada con ID:', newQuoteId, 'Versión:', newVersion);
      
      console.log('📝 PASO 3: Registrar en tabla de versiones');
      // Registrar en tabla de control de versiones
      await connection.execute(
        `INSERT INTO quote_versions (quote_id, quote_version_id, version, created_by, created_at)
         VALUES (?, ?, ?, ?, NOW())`,
        [originQuoteId, newQuoteId, newVersion, req.user.id]
      );
      
      console.log('✅ Versión registrada en quote_versions');
      
      console.log('📝 PASO 4: Consultar productos de la versión anterior para copiar product_id y componente');
      
      // Consultar productos de la versión anterior (currentQuote[0].id) para obtener product_id y componente
      const previousProducts = await connection.execute(
        `SELECT 
          codigo_producto,
          product_id,
          componente,
          codigo_grupo,
          grupo
         FROM model_has_products
         WHERE model_id = ? 
           AND model_type = 'App\\\\Models\\\\Quote\\\\Quote'
           AND deleted_at IS NULL`,
        [id] // id es la cotización que se está actualizando (versión anterior)
      );
      
      // Crear un mapa de productos anteriores por código
      const previousProductsMap = new Map();
      if (previousProducts[0] && previousProducts[0].length > 0) {
        previousProducts[0].forEach(p => {
          previousProductsMap.set(p.codigo_producto, {
            product_id: p.product_id,
            componente: p.componente,
            codigo_grupo: p.codigo_grupo,
            grupo: p.grupo
          });
        });
        console.log('📦 Productos de versión anterior encontrados:', previousProducts[0].length);
      }

      console.log('📝 PASO 5: Insertar productos nuevos en model_has_products');

      // Insertar los productos nuevos que vienen del frontend
      if (products && products.length > 0) {
        console.log('📦 Insertando productos nuevos en model_has_products (nueva versión)...');
        console.log('🔍 LOG DETALLADO UPDATE - Productos recibidos:', JSON.stringify(products, null, 2));
        
        const productInsertQuery = `
          INSERT INTO model_has_products (
            model_id,
            model_type,
            product_id,
            componente,
            espacio_id,
            codigo_producto,
            descripcion_producto,
            observaciones,
            cantidad,
            precio,
            descuento,
            valor_descuento,
            codigo_grupo,
            grupo,
            posicion,
            deleted_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
        `;

        // Crear un mapa para rastrear posiciones por espacio
        const posicionesPorEspacio = new Map();

        for (const product of products) {
          // Calcular valor_descuento para el producto padre
          const precioProducto = parseFloat(product.precio);
          const cantidadProducto = parseFloat(product.cantidad);
          const descuentoProducto = parseFloat(product.descuento) || 0;
          const valorDescuentoProducto = Math.round(descuentoProducto * precioProducto * cantidadProducto * 100) / 100;
          
          console.log(`📦 Insertando producto padre: ${product.codigo} - ${product.descripcion}`);
          console.log('🔍 LOG DETALLADO UPDATE - Producto padre recibido:', {
            codigo: product.codigo,
            descripcion: product.descripcion,
            ka_nl_articulo: product.ka_nl_articulo,
            espacio_id: product.espacio_id,
            componentes: product.componentes ? product.componentes.length : 0
          });
          
          // Calcular posición para este espacio
          const espacioId = product.espacio_id || null;
          const posicionActual = (posicionesPorEspacio.get(espacioId) || 0) + 1;
          posicionesPorEspacio.set(espacioId, posicionActual);
          
          // Guardar producto padre
          // product_id: Intentar usar ka_nl_articulo del SAG, si no existe, buscar en la versión anterior
          const previousData = previousProductsMap.get(product.codigo);
          let productIdPadre = product.ka_nl_articulo;
          let codigoGrupoPadre = product.codigo_grupo;
          let grupoPadre = product.grupo;
          
          // Si no viene ka_nl_articulo desde el frontend (producto de versión anterior), usar los datos de la versión anterior
          if (!productIdPadre && previousData) {
            productIdPadre = previousData.product_id;
            codigoGrupoPadre = codigoGrupoPadre || previousData.codigo_grupo;
            grupoPadre = grupoPadre || previousData.grupo;
            console.log(`📋 Usando datos de versión anterior para ${product.codigo}: product_id=${productIdPadre}`);
          }
          
          // Si aún no tiene valor, usar 0 como fallback
          productIdPadre = productIdPadre || 0;
          
          console.log('🔍 LOG DETALLADO UPDATE - Valores para INSERT producto padre:', {
            model_id: newQuoteId,
            model_type: 'App\\Models\\Quote\\Quote',
            product_id: productIdPadre,
            componente: null,
            espacio_id: product.espacio_id || null,
            codigo_producto: product.codigo,
            descripcion_producto: product.descripcion,
            observaciones: product.nota || null,
            cantidad: cantidadProducto,
            precio: precioProducto,
            descuento: descuentoProducto,
            valor_descuento: valorDescuentoProducto,
            codigo_grupo: codigoGrupoPadre || null,
            grupo: grupoPadre || null,
            posicion: product.posicion || posicionActual
          });
          
          const [parentResult] = await connection.execute(productInsertQuery, [
            newQuoteId,                           // model_id (nueva versión)
            'App\\Models\\Quote\\Quote',          // model_type
            productIdPadre,                       // product_id (ka_nl_articulo del SAG o de versión anterior)
            null,                                 // componente (NULL para padres)
            product.espacio_id || null,           // espacio_id (spaces.id)
            product.codigo,                       // codigo_producto
            product.descripcion,                  // descripcion_producto
            product.nota || null,                 // observaciones
            cantidadProducto,                     // cantidad
            precioProducto,                       // precio
            descuentoProducto,                    // descuento (porcentaje)
            valorDescuentoProducto,               // valor_descuento (en pesos)
            codigoGrupoPadre || null,             // codigo_grupo (del frontend o versión anterior)
            grupoPadre || null,                   // grupo (del frontend o versión anterior)
            product.posicion || posicionActual    // posicion
          ]);

          // Guardar componentes hijos si existen
          if (product.componentes && product.componentes.length > 0) {
            console.log(`📦 Insertando ${product.componentes.length} componentes hijos`);
            
            for (const componente of product.componentes) {
              const precioComponente = parseFloat(componente.precio);
              const cantidadComponente = parseFloat(componente.cantidad);
              const descuentoComponente = parseFloat(componente.descuento) || 0;
              const valorDescuentoComponente = Math.round(descuentoComponente * precioComponente * cantidadComponente * 100) / 100;
              
              console.log('🔍 LOG DETALLADO UPDATE - Componente hijo recibido:', {
                codigo: componente.codigo,
                descripcion: componente.descripcion,
                ka_nl_articulo: componente.ka_nl_articulo,
                codigo_grupo: componente.codigo_grupo,
                grupo: componente.grupo
              });
              
              // Buscar datos del componente hijo en la versión anterior
              const previousComponenteData = previousProductsMap.get(componente.codigo);
              let productIdHijo = componente.ka_nl_articulo;
              let codigoGrupoHijo = componente.codigo_grupo;
              let grupoHijo = componente.grupo;
              
              // Si no viene ka_nl_articulo desde el frontend, buscar en versión anterior
              if (!productIdHijo && previousComponenteData) {
                productIdHijo = previousComponenteData.product_id;
                codigoGrupoHijo = codigoGrupoHijo || previousComponenteData.codigo_grupo;
                grupoHijo = grupoHijo || previousComponenteData.grupo;
                console.log(`📋 Usando datos de versión anterior para componente ${componente.codigo}: product_id=${productIdHijo}`);
              } else if (productIdHijo && productIdPadre) {
                // Si viene ka_nl_articulo del hijo y del padre, concatenar
                productIdHijo = `${productIdPadre}${productIdHijo}`;
              } else {
                // Fallback a 0
                productIdHijo = productIdHijo || 0;
              }
              
              console.log('🔍 LOG DETALLADO UPDATE - Valores para INSERT componente hijo:', {
                model_id: newQuoteId,
                model_type: 'App\\Models\\Quote\\Quote',
                product_id: productIdHijo,
                componente: productIdPadre,
                espacio_id: null,
                codigo_producto: componente.codigo,
                descripcion_producto: componente.descripcion,
                observaciones: componente.nota || null,
                cantidad: cantidadComponente,
                precio: precioComponente,
                descuento: descuentoComponente,
                valor_descuento: valorDescuentoComponente,
                codigo_grupo: codigoGrupoHijo || null,
                grupo: grupoHijo || null,
                posicion: product.posicion || posicionActual
              });
              
              await connection.execute(productInsertQuery, [
                newQuoteId,                           // model_id (nueva versión)
                'App\\Models\\Quote\\Quote',          // model_type
                productIdHijo,                        // product_id (concatenado o de versión anterior)
                productIdPadre,                       // componente (product_id del padre)
                null,                                 // espacio_id (NULL para componentes hijos)
                componente.codigo,                    // codigo_producto
                componente.descripcion,               // descripcion_producto
                componente.nota || null,              // observaciones
                cantidadComponente,                   // cantidad
                precioComponente,                     // precio
                descuentoComponente,                  // descuento
                valorDescuentoComponente,             // valor_descuento
                codigoGrupoHijo || null,              // codigo_grupo (del frontend o versión anterior)
                grupoHijo || null,                    // grupo (del frontend o versión anterior)
                product.posicion || posicionActual    // posicion (heredar del padre)
              ]);
            }
          }
        }
        
        console.log('✅ Productos insertados en model_has_products para nueva versión:', products.length, 'productos totales');
        console.log('🔍 LOG FINAL UPDATE - Total productos procesados:', products.length);
      }

      // Confirmar transacción
      await connection.commit();
      
      console.log('✅ Transacción completada exitosamente');
      console.log('📊 Resumen:');
      console.log('  - Nueva versión ID:', newQuoteId);
      console.log('  - Versión número:', newVersion);
      console.log('  - Origin Quote ID:', originQuoteId);
      console.log('  - Productos:', products.length);

      res.json({
        success: true,
        message: `Cotización actualizada exitosamente - Versión ${newVersion} creada`,
        data: {
          id: newQuoteId,  // Devolver el ID de la NUEVA versión
          oldId: parseInt(id),  // ID de la versión anterior
          version: newVersion,
          originQuoteId: originQuoteId,
          client_id,
          fecha_vencimiento,
          unidad_negocio,
          subtotal,
          flete,
          descuentoValue,
          subtotalConDescuento,
          iva,
          total: totalFinal,
          estado: estadoValue,
          products_count: products.length
        }
      });

    } catch (error) {
      // Revertir transacción en caso de error
      await connection.rollback();
      throw error;
    } finally {
      // Liberar la conexión
      connection.release();
    }

  } catch (error) {
    console.error('Error actualizando cotización:', error);
    res.status(500).json({
      success: false,
      message: 'Error actualizando cotización',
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
    if (search && typeof search === 'string' && search.trim()) {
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
      if (Array.isArray(tipoInmueble) && tipoInmueble.length > 0) {
        const placeholders = tipoInmueble.map(() => '?').join(',');
        whereConditions.push(`quotes.tipo_inmueble_id IN (${placeholders})`);
        queryParams.push(...tipoInmueble);
      } else {
      whereConditions.push('quotes.tipo_inmueble_id = ?');
      queryParams.push(tipoInmueble);
      }
    }
    
    // Filtro por No. Cotización (busca por origin_quote o id)
    if (idCotizacion && idCotizacion.toString().trim()) {
      whereConditions.push('COALESCE(quotes.origin_quote, quotes.id) = ?');
      queryParams.push(idCotizacion.toString().trim());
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
      whereConditions.push('DATE(quotes.fecha_vencimiento) >= ?');
      queryParams.push(dateFrom);
    }
    
    if (dateTo) {
      whereConditions.push('DATE(quotes.fecha_vencimiento) <= ?');
      queryParams.push(dateTo);
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    // Limitar exportación a máximo 10,000 registros por seguridad
    const countSql = `
      SELECT COUNT(*) as total 
      FROM quotes 
      LEFT JOIN clients ON quotes.client_id = clients.id 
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
        quotes.total as 'Valor Total',
        quotes.descuento_value as 'Descuento',
        quotes.iva as 'IVA',
        quotes.total as 'Valor Final',
        DATE_FORMAT(quotes.fecha_vencimiento, '%d/%m/%Y') as 'Fecha Vencimiento',
        DATE_FORMAT(quotes.created_at, '%d/%m/%Y %H:%i') as 'Fecha Creación',
        DATE_FORMAT(quotes.updated_at, '%d/%m/%Y %H:%i') as 'Última Actualización'
      FROM quotes 
      LEFT JOIN clients ON quotes.client_id = clients.id 
      LEFT JOIN users ON quotes.created_by = users.id 
      LEFT JOIN cost_center ON quotes.centro_costo = cost_center.id 
      LEFT JOIN quote_status ON quotes.estado = quote_status.id 
      LEFT JOIN types_property ON types_property.id = quotes.tipo_inmueble_id 
      ${whereClause}
      ORDER BY COALESCE(quotes.created_at, quotes.id) DESC, quotes.id DESC
    `;
    
    const quotes = await query(exportSql, queryParams);
    
    // Crear libro de trabajo Excel
    const workbook = XLSX.utils.book_new();
    
    // Hoja principal con datos de cotizaciones
    const worksheet = XLSX.utils.json_to_sheet(quotes);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Cotizaciones');
    
    // Hoja de metadatos
    const metadata = [
      ['Reporte de Cotizaciones Tienda - Luma CRM'],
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
    const filename = `Cotizaciones_Tienda_Luma_${new Date().toISOString().split('T')[0]}.xlsx`;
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

// Descargar PDF de cotización
export const downloadQuotePDF = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Obtener datos de la cotización
    const quoteQuery = `
      SELECT 
        q.*,
        c.nombre as cliente_nombre,
        c.documento as cliente_documento,
        c.direccion as cliente_direccion,
        c.telefono_principal as cliente_telefono,
        c.email as cliente_email,
        u.full_name as asesor_nombre,
        cc.nombre as centro_costo_nombre,
        fp.forma_pago as forma_pago_nombre,
        tp.tipo_inmueble,
        qs.estado as estado_nombre
      FROM quotes q
      LEFT JOIN clients c ON c.id = q.client_id
      LEFT JOIN users u ON u.id = q.created_by
      LEFT JOIN cost_center cc ON cc.id = q.centro_costo
      LEFT JOIN formas_pagos fp ON fp.id = q.forma_pago
      LEFT JOIN types_property tp ON tp.id = q.tipo_inmueble_id
      LEFT JOIN quote_status qs ON qs.id = q.estado
      WHERE q.id = ?
    `;
    
    const quotes = await query(quoteQuery, [id]);
    
    if (quotes.length === 0) {
      return res.status(404).json({ message: 'Cotización no encontrada' });
    }
    
    const quote = quotes[0];
    
    // NUEVO: Obtener productos desde model_has_products
    const productsQuery = `
      SELECT 
        mhp.id,
        mhp.product_id,
        mhp.componente,
        mhp.espacio_id,
        mhp.codigo_producto as product_code,
        mhp.descripcion_producto as product_name,
        mhp.observaciones as notes,
        mhp.cantidad as quantity,
        mhp.precio as unit_price,
        mhp.descuento,
        mhp.valor_descuento,
        mhp.codigo_grupo,
        mhp.grupo,
        (mhp.cantidad * mhp.precio) as total_price,
        s.espacio as espacio
      FROM model_has_products mhp
      LEFT JOIN spaces s ON s.id = mhp.espacio_id
      WHERE mhp.model_id = ?
        AND mhp.model_type = 'App\\\\Models\\\\Quote\\\\Quote'
        AND mhp.deleted_at IS NULL
      ORDER BY 
        CASE WHEN mhp.componente IS NULL THEN 0 ELSE 1 END,
        mhp.id ASC
    `;
    
    const products = await query(productsQuery, [id]);
    
    // Generar HTML para el PDF (versión simplificada para testing)
    const html = generateSimpleQuoteHTML(quote, products);
    
    console.log('📄 HTML generado, longitud:', html.length, 'caracteres');
    
    // Generar PDF usando Puppeteer
    console.log('🚀 Iniciando generación de PDF para cotización:', id);
    
    let browser;
    try {
      browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox', 
          '--disable-setuid-sandbox', 
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--disable-web-security'
        ]
      });
      
      console.log('📄 Browser lanzado, creando página...');
      const page = await browser.newPage();
      
      // Configurar viewport
      await page.setViewport({ width: 1200, height: 800 });
      
      console.log('📝 Estableciendo contenido HTML...');
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 30000 
      });
      
      // Esperar un poco más para que se carguen los estilos
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      console.log('🔄 Generando PDF...');
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: false,
        displayHeaderFooter: false,
        tagged: true,
        outline: false,
        margin: {
          top: '20mm',
          right: '15mm',
          bottom: '20mm',
          left: '15mm'
        }
      });
      
      console.log('📊 PDF generado, tamaño:', pdfBuffer.length, 'bytes');
      
      if (pdfBuffer.length === 0) {
        throw new Error('PDF generado está vacío');
      }
      
      // Validar que el PDF tenga el header correcto
      const pdfHeader = pdfBuffer.slice(0, 4).toString('ascii');
      console.log('📋 PDF header (ASCII):', pdfHeader);
      console.log('📋 PDF header (bytes):', Array.from(pdfBuffer.slice(0, 4)));
      
      // Verificar si es un PDF válido
      if (pdfHeader === '%PDF') {
        console.log('✅ PDF válido con header correcto');
      } else {
        console.log('⚠️ Header no es %PDF, pero continuando...');
        console.log('📋 Header real:', pdfHeader);
      }
      
      // Configurar headers para PDF
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="cotizacion_${id}.pdf"`);
      res.setHeader('Content-Length', pdfBuffer.length);
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      
      // Enviar el PDF generado
      res.end(pdfBuffer);
      
    } catch (error) {
      console.error('❌ Error generando PDF:', error);
      throw error;
    } finally {
      if (browser) {
        await browser.close();
        console.log('✅ Browser cerrado');
      }
    }
    
  } catch (error) {
    console.error('Error generando PDF:', error);
    res.status(500).json({ message: 'Error al generar PDF' });
  }
};

// Función auxiliar para generar HTML simple de la cotización (para testing)
function generateSimpleQuoteHTML(quote, products) {
  const formatCurrency = (amount) => {
    // Convertir a número si es string
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    // Verificar que sea un número válido
    if (isNaN(numericAmount)) {
      return '0,00';
    }
    
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(numericAmount || 0).replace('$', '');
    return formatted.replace(/,/g, '|').replace(/\./g, ',').replace(/\|/g, '.');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Cotización ${quote.id}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
        .info-section { margin-bottom: 20px; }
        .info-row { margin-bottom: 8px; }
        .info-label { font-weight: bold; display: inline-block; width: 150px; }
        .products-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        .products-table th, .products-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        .products-table th { background-color: #f2f2f2; }
        .total-section { margin-top: 20px; text-align: right; }
        .total-row { font-weight: bold; font-size: 16px; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>COTIZACIÓN #${quote.id}</h1>
        <p>Luma Ilumina</p>
        <p>Fecha: ${formatDate(quote.created_at)}</p>
      </div>
      
      <div class="info-section">
        <h3>Información del Cliente</h3>
        <div class="info-row">
          <span class="info-label">Cliente:</span>
          <span>${quote.cliente_nombre || 'N/A'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Documento:</span>
          <span>${quote.cliente_documento || 'N/A'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Teléfono:</span>
          <span>${quote.cliente_telefono || 'N/A'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Email:</span>
          <span>${quote.cliente_email || 'N/A'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Asesor:</span>
          <span>${quote.asesor_nombre || 'N/A'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Vigencia:</span>
          <span>${formatDate(quote.fecha_vencimiento)}</span>
        </div>
      </div>
      
      <table class="products-table">
        <thead>
          <tr>
            <th>Código</th>
            <th>Descripción</th>
            <th>Cantidad</th>
            <th>Precio Unitario</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${products.map(product => {
            const isChild = product.parent_id !== null;
            const indentClass = isChild ? 'style="padding-left: 20px; font-style: italic; color: #666;"' : '';
            const prefix = isChild ? '└─ ' : '';
            
            return `
            <tr>
              <td ${indentClass}>${prefix}${product.product_code || 'N/A'}</td>
              <td ${indentClass}>${product.product_name || 'N/A'}</td>
              <td ${indentClass}>${product.quantity || 0}</td>
              <td ${indentClass}>${formatCurrency(product.unit_price)}</td>
              <td ${indentClass}>${formatCurrency(product.total_price)}</td>
            </tr>
            `;
          }).join('')}
        </tbody>
      </table>
      
      <div class="total-section">
        <div class="info-row">
          <span class="info-label">Subtotal:</span>
          <span>${formatCurrency(quote.subtotal)}</span>
        </div>
        <div class="info-row">
          <span class="info-label">IVA:</span>
          <span>${formatCurrency(quote.iva)}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Flete:</span>
          <span>${formatCurrency(quote.flete)}</span>
        </div>
        <div class="info-row total-row">
          <span class="info-label">TOTAL:</span>
          <span>${formatCurrency(quote.total)}</span>
        </div>
      </div>
      
      <div style="text-align: center; margin-top: 30px; color: #666;">
        <p>www.lamparasluma_demo.com</p>
      </div>
    </body>
    </html>
  `;
}

// Función auxiliar para generar HTML de la cotización
function generateQuoteHTML(quote, products) {
  const formatCurrency = (amount) => {
    // Convertir a número si es string
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    // Verificar que sea un número válido
    if (isNaN(numericAmount)) {
      return '0,00';
    }
    
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(numericAmount || 0).replace('$', '');
    return formatted.replace(/,/g, '|').replace(/\./g, ',').replace(/\|/g, '.');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Cotización ${quote.id}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
          background-color: #ffffff;
          color: #333;
          line-height: 1.4;
        }
        
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        
        /* Header */
        .header { 
          display: flex; 
          justify-content: space-between; 
          align-items: center;
          margin-bottom: 30px;
          background: linear-gradient(135deg, #2c3e50 0%, #34495e 100%);
          color: white;
          padding: 20px;
          border-radius: 8px;
        }
        .header-left h1 { 
          font-size: 32px; 
          font-weight: bold; 
          margin-bottom: 5px;
        }
        .header-right { text-align: right; }
        .logo { 
          font-size: 24px; 
          font-weight: bold; 
          margin-bottom: 5px;
        }
        .logo-subtitle { 
          font-size: 14px; 
          opacity: 0.9;
        }
        
        /* Client Info Section */
        .client-info { 
          display: grid; 
          grid-template-columns: 1fr 1fr; 
          gap: 30px; 
          margin-bottom: 30px;
        }
        .info-column { 
          background: #f8f9fa; 
          padding: 20px; 
          border-radius: 8px;
          border-left: 4px solid #3498db;
        }
        .info-item { 
          display: flex; 
          margin-bottom: 12px;
          align-items: center;
        }
        .info-label { 
          font-weight: 600; 
          color: #2c3e50;
          min-width: 140px;
          font-size: 14px;
        }
        .info-value { 
          color: #34495e;
          font-size: 14px;
        }
        
        /* Products Table */
        .products-section { margin-bottom: 30px; }
        .section-title { 
          font-size: 18px; 
          font-weight: bold; 
          color: #2c3e50;
          margin-bottom: 15px;
          padding-bottom: 8px;
          border-bottom: 2px solid #3498db;
        }
        
        .products-table { 
          width: 100%; 
          border-collapse: collapse; 
          background: white;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .products-table th { 
          background: linear-gradient(135deg, #2c3e50 0%, #34495e 100%);
          color: white;
          padding: 15px 12px;
          text-align: left;
          font-weight: 600;
          font-size: 13px;
        }
        .products-table td { 
          padding: 12px;
          border-bottom: 1px solid #ecf0f1;
          font-size: 13px;
        }
        .products-table tbody tr:hover { 
          background-color: #f8f9fa;
        }
        .products-table tbody tr:last-child td { 
          border-bottom: none;
        }
        
        /* Totals Section */
        .totals-section { 
          background: #f8f9fa; 
          padding: 20px; 
          border-radius: 8px;
          border-left: 4px solid #27ae60;
        }
        .totals-grid { 
          display: grid; 
          grid-template-columns: 1fr 1fr; 
          gap: 20px;
        }
        .total-item { 
          display: flex; 
          justify-content: space-between; 
          margin-bottom: 8px;
          padding: 8px 0;
        }
        .total-label { 
          font-weight: 600; 
          color: #2c3e50;
        }
        .total-value { 
          color: #34495e;
          font-weight: 500;
        }
        .total-final { 
          border-top: 2px solid #27ae60;
          padding-top: 12px;
          margin-top: 12px;
          font-size: 16px;
          font-weight: bold;
          color: #27ae60;
        }
        
        /* Footer */
        .footer { 
          text-align: center; 
          margin-top: 30px; 
          padding: 20px;
          color: #7f8c8d;
          font-size: 14px;
        }
        
        /* Responsive */
        @media (max-width: 768px) {
          .client-info { grid-template-columns: 1fr; }
          .totals-grid { grid-template-columns: 1fr; }
          .header { flex-direction: column; text-align: center; }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <!-- Header -->
        <div class="header">
          <div class="header-left">
            <h1>COTIZACIÓN</h1>
          </div>
          <div class="header-right">
            <div class="logo">luma_demo</div>
            <div class="logo-subtitle">ilumina</div>
          </div>
        </div>
        
        <!-- Client Information -->
        <div class="client-info">
          <div class="info-column">
            <div class="info-item">
              <span class="info-label">Fecha:</span>
              <span class="info-value">${formatDate(quote.created_at)}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Nombre o razón social:</span>
              <span class="info-value">${quote.cliente_nombre || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Cédula o NIT:</span>
              <span class="info-value">${quote.cliente_documento || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Asesor:</span>
              <span class="info-value">${quote.asesor_nombre || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Vigencia de la cotización:</span>
              <span class="info-value">${formatDate(quote.fecha_vencimiento)}</span>
            </div>
          </div>
          
          <div class="info-column">
            <div class="info-item">
              <span class="info-label">Número de cotización:</span>
              <span class="info-value">CT-${quote.id}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Celular:</span>
              <span class="info-value">${quote.cliente_telefono || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Correo:</span>
              <span class="info-value">${quote.cliente_email || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Canal o tienda:</span>
              <span class="info-value">${quote.unidad_negocio || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Forma de Pago:</span>
              <span class="info-value">${quote.forma_pago_nombre || 'N/A'}</span>
            </div>
          </div>
        </div>
        
        <!-- Products Section -->
        <div class="products-section">
          <h2 class="section-title">Productos Cotizados</h2>
          <table class="products-table">
            <thead>
              <tr>
                <th>Espacio</th>
                <th>Código</th>
                <th>Nombre</th>
                <th>Descripción</th>
                <th>Cantidad</th>
                <th>Precio Unitario</th>
                <th>Descuento</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${products.map(product => `
                <tr>
                  <td>${product.espacio || 'General'}</td>
                  <td>${product.product_code || 'N/A'}</td>
                  <td>${product.product_name || 'N/A'}</td>
                  <td>${product.product_description || 'N/A'}</td>
                  <td>${product.quantity || 0}</td>
                  <td>${formatCurrency(product.unit_price)}</td>
                  <td>0%</td>
                  <td>${formatCurrency(product.total_price)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        
        <!-- Totals Section -->
        <div class="totals-section">
          <h2 class="section-title">Resumen Financiero</h2>
          <div class="totals-grid">
            <div>
              <div class="total-item">
                <span class="total-label">Subtotal:</span>
                <span class="total-value">${formatCurrency(quote.subtotal)}</span>
              </div>
              <div class="total-item">
                <span class="total-label">Descuento:</span>
                <span class="total-value">${formatCurrency(quote.descuento_value)}</span>
              </div>
            </div>
            <div>
              <div class="total-item">
                <span class="total-label">IVA:</span>
                <span class="total-value">${formatCurrency(quote.iva)}</span>
              </div>
              <div class="total-item">
                <span class="total-label">Flete:</span>
                <span class="total-value">${formatCurrency(quote.flete)}</span>
              </div>
            </div>
          </div>
          <div class="total-item total-final">
            <span class="total-label">TOTAL:</span>
            <span class="total-value">${formatCurrency(quote.total)}</span>
          </div>
        </div>
        
        <!-- Footer -->
        <div class="footer">
          <p>www.lamparasluma_demo.com</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

// Obtener historial de versiones de una cotización
export async function getQuoteVersionHistory(req, res) {
  try {
    const { id } = req.params;
    
    console.log('📚 Obteniendo historial de versiones para cotización:', id);
    
    // Primero obtener la cotización actual para determinar el origin_quote
    const currentQuote = await query(
      'SELECT id, version, origin_quote FROM quotes WHERE id = ?',
      [id]
    );
    
    if (!currentQuote || currentQuote.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cotización no encontrada'
      });
    }
    
    // Determinar el origin_quote (si es null, usar el mismo id)
    const originQuoteId = currentQuote[0].origin_quote || currentQuote[0].id;
    
    console.log('📊 Origin Quote ID:', originQuoteId);
    
    // Obtener todas las versiones (incluyendo la versión 1 original)
    const versionsQuery = `
      SELECT 
        quotes.id,
        quotes.version,
        quotes.origin_quote,
        quotes.created_at,
        quotes.updated_at,
        quotes.total,
        quotes.subtotal,
        quotes.estado,
        COALESCE(users.full_name, 'Usuario no encontrado') as created_by_name,
        COALESCE(quote_status.estado, 'Sin estado') as estado_nombre
      FROM quotes
      LEFT JOIN users ON users.id = quotes.created_by
      LEFT JOIN quote_status ON quote_status.id = quotes.estado
      WHERE quotes.id = ? OR quotes.origin_quote = ?
      ORDER BY quotes.version ASC
    `;
    
    const versions = await query(versionsQuery, [originQuoteId, originQuoteId]);
    
    console.log('📚 Versiones encontradas:', versions.length);
    
    // También obtener información de quote_versions para detalles adicionales
    const versionDetailsQuery = `
      SELECT 
        qv.*,
        COALESCE(users.full_name, 'Usuario no encontrado') as modified_by_name
      FROM quote_versions qv
      LEFT JOIN users ON users.id = qv.created_by
      WHERE qv.quote_id = ?
      ORDER BY qv.version ASC
    `;
    
    const versionDetails = await query(versionDetailsQuery, [originQuoteId]);
    
    // Combinar información
    const versionsWithDetails = versions.map(v => {
      const detail = versionDetails.find(d => d.quote_version_id === v.id);
      return {
        ...v,
        modified_by: detail ? detail.modified_by_name : v.created_by_name,
        notes: detail ? detail.notes : null,
        is_current: v.id === parseInt(id)
      };
    });
    
    res.json({
      success: true,
      data: {
        originQuoteId,
        currentQuoteId: parseInt(id),
        currentVersion: currentQuote[0].version,
        totalVersions: versions.length,
        versions: versionsWithDetails
      }
    });
    
  } catch (error) {
    console.error('Error obteniendo historial de versiones:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo historial de versiones',
      error: error.message
    });
  }
}

// Obtener una versión específica de una cotización
export async function getQuoteVersion(req, res) {
  try {
    const { versionId } = req.params;
    
    console.log('📄 Obteniendo versión específica de cotización:', versionId);
    
    // Reutilizar la función getQuoteById pero con el versionId
    req.params.id = versionId;
    return getQuoteById(req, res);
    
  } catch (error) {
    console.error('Error obteniendo versión de cotización:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo versión de cotización',
      error: error.message
    });
  }
}

// Endpoint temporal para ejecutar migración de posicion
export async function addPosicionField(req, res) {
  try {
    console.log('🔧 Ejecutando migración: Agregar campo posicion a model_has_products');
    
    // Verificar si la columna ya existe
    const checkColumnQuery = `
      SELECT COUNT(*) as count 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'luma_demo' 
        AND TABLE_NAME = 'model_has_products' 
        AND COLUMN_NAME = 'posicion'
    `;
    
    const [columnCheck] = await query(checkColumnQuery);
    const columnExists = columnCheck[0].count > 0;
    
    if (columnExists) {
      console.log('✅ Columna posicion ya existe');
    } else {
      // Agregar la columna
      const addColumnQuery = `
        ALTER TABLE model_has_products 
        ADD COLUMN posicion INT NULL COMMENT "Posición del producto dentro del espacio"
      `;
      await query(addColumnQuery);
      console.log('✅ Columna posicion agregada');
    }
    
    // Verificar si el índice ya existe
    const checkIndexQuery = `
      SELECT COUNT(*) as count 
      FROM INFORMATION_SCHEMA.STATISTICS 
      WHERE TABLE_SCHEMA = 'luma_demo' 
        AND TABLE_NAME = 'model_has_products' 
        AND INDEX_NAME = 'idx_model_has_products_posicion'
    `;
    
    const [indexCheck] = await query(checkIndexQuery);
    const indexExists = indexCheck[0].count > 0;
    
    if (indexExists) {
      console.log('✅ Índice idx_model_has_products_posicion ya existe');
    } else {
      // Crear el índice
      const addIndexQuery = `
        CREATE INDEX idx_model_has_products_posicion 
        ON model_has_products(model_id, espacio_id, posicion)
      `;
      await query(addIndexQuery);
      console.log('✅ Índice idx_model_has_products_posicion creado');
    }
    
    // Asignar posiciones a registros existentes
    const assignPositionsQuery = `
      UPDATE model_has_products 
      SET posicion = (
        SELECT row_number 
        FROM (
          SELECT id, 
                 ROW_NUMBER() OVER (
                   PARTITION BY model_id, espacio_id 
                   ORDER BY id ASC
                 ) as row_number
          FROM model_has_products 
          WHERE deleted_at IS NULL
        ) as ranked
        WHERE ranked.id = model_has_products.id
      )
      WHERE posicion IS NULL 
        AND deleted_at IS NULL
    `;
    
    const [result] = await query(assignPositionsQuery);
    console.log(`✅ ${result.affectedRows} registros actualizados con posiciones`);
    
    // Mostrar resumen
    const summaryQuery = `
      SELECT 
        COUNT(*) as total_registros,
        COUNT(CASE WHEN posicion IS NOT NULL THEN 1 END) as registros_con_posicion,
        COUNT(CASE WHEN posicion IS NULL THEN 1 END) as registros_sin_posicion
      FROM model_has_products 
      WHERE deleted_at IS NULL
    `;
    
    const [summary] = await query(summaryQuery);
    
    res.json({
      success: true,
      message: 'Migración completada exitosamente',
      data: {
        columnAdded: !columnExists,
        indexCreated: !indexExists,
        recordsUpdated: result.affectedRows,
        summary: summary[0]
      }
    });
    
  } catch (error) {
    console.error('❌ Error durante la migración:', error);
    res.status(500).json({
      success: false,
      message: 'Error durante la migración',
      error: error.message
    });
  }
}
