import { query, default as pool } from '../config/db.js';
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
    
    // Consulta principal con paginación optimizada
    const quotesQuery = `
      SELECT 
        quotes.id,
        COALESCE(clients.nombre, 'Cliente no encontrado') as cliente,
        COALESCE(quotes.total, 0) as total,
        quotes.created_at,
        quotes.fecha_vencimiento,
        COALESCE(users.full_name, 'Usuario no encontrado') as asesor,
        quotes.unidad_negocio,
        COALESCE(cost_center.nombre, 'Sin centro de costo') as centro_costo,
        COALESCE(quote_status.estado, 'Sin estado') as estado,
        COALESCE(types_property.tipo_inmueble, 'Sin tipo') as tipo_inmueble,
        quotes.motivo_anulacion
      FROM quotes
      LEFT JOIN clients ON clients.id = quotes.client_id
      LEFT JOIN users ON users.id = quotes.created_by
      LEFT JOIN cost_center ON cost_center.id = quotes.centro_costo
      LEFT JOIN quote_status ON quote_status.id = quotes.estado
      LEFT JOIN types_property ON types_property.id = quotes.tipo_inmueble_id
      ${whereClause}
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
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID de cotización requerido'
      });
    }

      const productsQuery = `
        SELECT 
          pq.id,
          pq.product_code,
          pq.product_name,
          pq.product_description,
          pq.quantity,
          pq.unit_price,
          pq.total_price,
          0.00 as descuento,
          pq.created_at,
          pq.updated_at,
          u.full_name as created_by_name,
          ROW_NUMBER() OVER (ORDER BY pq.created_at ASC) as row_num
        FROM products_quotes pq
        LEFT JOIN users u ON u.id = pq.created_by
        WHERE pq.quote_id = ?
        ORDER BY pq.created_at ASC
      `;

    const products = await query(productsQuery, [id]);
    
    res.json({
      success: true,
      data: products
    });
    
  } catch (error) {
    console.error('Error obteniendo productos de cotización:', error);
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

      const flete = parseFloat(financialData.flete) || 0;
      const descuentoValue = parseFloat(financialData.descuentoValue) || 0;
      const subtotalConDescuento = subtotal - descuentoValue;
      const iva = parseFloat(financialData.iva) || 0;
      const totalFinal = subtotalConDescuento + flete + iva;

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
          created_by,
          updated_by,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;

      // Convertir centro_costo a string si es necesario
      const centroCostoStr = centro_costo ? centro_costo.toString() : null;
      
      // Usar forma_pago ID directamente (la columna es INT, no ENUM)
      const formaPagoId = forma_pago !== null && forma_pago !== undefined ? parseInt(forma_pago) : 1; // Valor por defecto: ID 1 (CONTADO)
      console.log('🔍 Debug - forma_pago ID recibido:', forma_pago, 'tipo:', typeof forma_pago);
      console.log('🔍 Debug - forma_pago ID procesado:', formaPagoId, 'tipo:', typeof formaPagoId);
      console.log('🔍 Debug - tipo_referidos recibido:', tipo_referidos, 'tipo:', typeof tipo_referidos);
      console.log('🔍 Debug - referido procesado:', referido, 'tipo:', typeof referido);
      console.log('🔍 Debug - financialData recibido:', financialData);
      console.log('🔍 Debug - iva del financialData:', financialData.iva, 'tipo:', typeof financialData.iva);
      console.log('🔍 Debug - tipo_referidos procesado para INSERT:', tipo_referidos || null);

      const insertParams = [
        client_id,                    // 1
        fecha_vencimiento,           // 2
        unidad_negocio,              // 3
        tipo_referidos || null,      // 4 tipo_referidos
        centroCostoStr,              // 5
        formaPagoId,                 // 6
        tiempo_entrega,              // 7
        direccion_entrega,           // 8
        ciudad_entrega,              // 9
        tipo_inmueble,               // 10
        descuento ?? null,           // 11
        descuentoValue,              // 12
        nota_despacho ?? null,       // 13
        subtotal,                    // 14
        flete,                       // 15
        subtotalConDescuento,        // 16
        iva,                         // 17
        totalFinal,                  // 18
        estadoValue,                 // 19
        converted_to_order,          // 20
        referido || null,            // 21 referido
        req.user.id,                 // 22 created_by
        req.user.id                  // 23 updated_by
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

      // Debug específico para campos financieros
      console.log('🔍 Debug - Campos financieros específicos:');
      console.log('  subtotal:', subtotal);
      console.log('  flete:', flete);
      console.log('  descuentoValue:', descuentoValue);
      console.log('  subtotalConDescuento:', subtotalConDescuento);
      console.log('  iva:', iva);
      console.log('  totalFinal:', totalFinal);
      console.log('  estadoValue:', estadoValue);
      
      // Debug adicional para identificar el problema
      console.log('🔍 Debug - Verificando tipos de datos:');
      insertParams.forEach((param, index) => {
        console.log(`Parámetro ${index}: ${typeof param} = ${param}`);
      });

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

      // Insertar productos de la cotización
      if (products && products.length > 0) {
        const productInsertQuery = `
          INSERT INTO products_quotes (
            quote_id,
            product_code,
            product_name,
            product_description,
            quantity,
            unit_price,
            total_price,
            descuento,
            created_by,
            updated_by,
            created_at,
            updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
        `;

        for (const product of products) {
          // Guardar producto padre
          const productTotal = parseFloat(product.cantidad) * parseFloat(product.precio);
          
          await connection.execute(productInsertQuery, [
            quoteId,
            product.codigo,
            product.descripcion,
            product.nota ?? null,
            parseFloat(product.cantidad),
            parseFloat(product.precio),
            productTotal,
            parseFloat(product.descuento) || 0, // Agregar descuento
            req.user.id, // created_by
            req.user.id  // updated_by
          ]);

          // Guardar componentes hijos si existen
          if (product.componentes && product.componentes.length > 0) {
            for (const componente of product.componentes) {
              const componenteTotal = parseFloat(componente.cantidad) * parseFloat(componente.precio);
              
              await connection.execute(productInsertQuery, [
                quoteId,
                componente.codigo,
                componente.descripcion,
                componente.nota ?? null,
                parseFloat(componente.cantidad),
                parseFloat(componente.precio),
                componenteTotal,
                0, // Los componentes hijos no tienen descuento individual
                req.user.id, // created_by
                req.user.id  // updated_by
              ]);
            }
          }
        }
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

// Actualizar cotización existente
export async function updateQuote(req, res) {
  try {
    console.log('🔄 Iniciando actualización de cotización');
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

    const flete = parseFloat(financialData.flete) || 0;
    const descuentoValue = parseFloat(financialData.descuentoValue) || 0;
    const subtotalConDescuento = subtotal - descuentoValue;
    const iva = parseFloat(financialData.iva) || 0;
    const totalFinal = subtotalConDescuento + flete + iva;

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
      // Convertir centro_costo a string si es necesario
      const centroCostoStr = centro_costo ? centro_costo.toString() : null;
      
      // Usar forma_pago ID directamente (la columna es INT, no ENUM)
      const formaPagoId = forma_pago !== null && forma_pago !== undefined ? parseInt(forma_pago) : 1; // Valor por defecto: ID 1 (CONTADO)
      console.log('🔍 Debug Update - forma_pago ID recibido:', forma_pago, 'procesado a:', formaPagoId);
      console.log('🔍 Debug Update - tipo_referidos recibido:', tipo_referidos, 'tipo:', typeof tipo_referidos);
      console.log('🔍 Debug Update - financialData recibido:', financialData);
      console.log('🔍 Debug Update - iva del financialData:', financialData.iva, 'tipo:', typeof financialData.iva);

      // Actualizar cotización
      const updateQuery = `
        UPDATE quotes SET
          client_id = ?,
          fecha_vencimiento = ?,
          unidad_negocio = ?,
          tipo_referidos = ?,
          centro_costo = ?,
          forma_pago = ?,
          tiempo_entrega = ?,
          direccion_entrega = ?,
          ciudad = ?,
          tipo_inmueble_id = ?,
          descuento = ?,
          descuento_value = ?,
          nota_despacho = ?,
          subtotal = ?,
          flete = ?,
          subtotal_con_descuento = ?,
          iva = ?,
          total = ?,
          estado = ?,
          converted_to_order = ?,
          updated_by = ?,
          updated_at = NOW()
        WHERE id = ?
      `;

      const updateParams = [
        client_id,
        fecha_vencimiento,
        unidad_negocio,
        tipo_referidos || null,
        centroCostoStr,
        formaPagoId,
        tiempo_entrega,
        direccion_entrega,
        ciudad_entrega,
        tipo_inmueble,
        descuento ?? null,
        descuentoValue,
        nota_despacho ?? null,
        subtotal,
        flete,
        subtotalConDescuento,
        iva,
        totalFinal,
        estadoValue,
        converted_to_order,
        req.user.id,
        id
      ];

      console.log('🔍 Debug - Ejecutando UPDATE en quotes...');
      console.log('🔍 Debug - Query SQL:', updateQuery);
      console.log('🔍 Debug - Parámetros:', updateParams);
      console.log('🔍 Debug - formaPagoId específico:', formaPagoId, 'tipo:', typeof formaPagoId);
      
      const updateResult = await connection.execute(updateQuery, updateParams);
      
      if (updateResult[0].affectedRows === 0) {
        throw new Error('Cotización no encontrada');
      }

      // Eliminar productos existentes
      await connection.execute('DELETE FROM products_quotes WHERE quote_id = ?', [id]);

      // Insertar productos actualizados
      if (products && products.length > 0) {
        const productInsertQuery = `
          INSERT INTO products_quotes (
            quote_id,
            product_code,
            product_name,
            product_description,
            quantity,
            unit_price,
            total_price,
            descuento,
            created_by,
            updated_by,
            created_at,
            updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
        `;

        for (const product of products) {
          // Guardar producto padre
          const productTotal = parseFloat(product.cantidad) * parseFloat(product.precio);
          
          await connection.execute(productInsertQuery, [
            id,
            product.codigo,
            product.descripcion,
            product.nota ?? null,
            parseFloat(product.cantidad),
            parseFloat(product.precio),
            productTotal,
            parseFloat(product.descuento) || 0, // Agregar descuento
            req.user.id,
            req.user.id
          ]);

          // Guardar componentes hijos si existen
          if (product.componentes && product.componentes.length > 0) {
            for (const componente of product.componentes) {
              const componenteTotal = parseFloat(componente.cantidad) * parseFloat(componente.precio);
              
              await connection.execute(productInsertQuery, [
                id,
                componente.codigo,
                componente.descripcion,
                componente.nota ?? null,
                parseFloat(componente.cantidad),
                parseFloat(componente.precio),
                componenteTotal,
                0, // Los componentes hijos no tienen descuento individual
                req.user.id,
                req.user.id
              ]);
            }
          }
        }
      }

      // Confirmar transacción
      await connection.commit();

      res.json({
        success: true,
        message: 'Cotización actualizada exitosamente',
        data: {
          id: parseInt(id),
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
