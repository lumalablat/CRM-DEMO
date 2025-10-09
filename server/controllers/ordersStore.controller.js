import { query, default as pool } from '../config/db.js';
import XLSX from 'xlsx';

// Obtener pedidos de tienda con filtros y paginación
export async function getOrders(req, res) {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '',
      estado,
      cliente,
      asesor,
      unidadNegocio,
      centroCosto,
      enviadoSAG,
      estadoSAG,
      dateFrom,
      dateTo
    } = req.query;
    
    const offset = (page - 1) * limit;
    
    // Construir condiciones WHERE
    let whereConditions = [];
    let queryParams = [];
    
    // Búsqueda general
    if (search && search.trim()) {
      whereConditions.push(`(
        orders.id LIKE ? OR 
        orders.consecutivo LIKE ? OR
        clients.nombre LIKE ? OR 
        users.full_name LIKE ? OR
        orders.unidad_negocio LIKE ? OR
        cost_center.nombre LIKE ? OR
        order_status.estado LIKE ?
      )`);
      const searchPattern = `%${search.trim()}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }
    
    // Filtro por estado
    if (estado && estado.length > 0) {
      const estadoPlaceholders = estado.map(() => '?').join(',');
      whereConditions.push(`orders.estado IN (${estadoPlaceholders})`);
      queryParams.push(...estado);
    }
    
    // Filtro por cliente (selección múltiple)
    if (cliente && Array.isArray(cliente) && cliente.length > 0) {
      const clientePlaceholders = cliente.map(() => '?').join(',');
      whereConditions.push(`orders.client_id IN (${clientePlaceholders})`);
      queryParams.push(...cliente);
    }
    
    // Filtro por asesor (selección múltiple)
    if (asesor && Array.isArray(asesor) && asesor.length > 0) {
      const asesorPlaceholders = asesor.map(() => '?').join(',');
      whereConditions.push(`orders.created_by IN (${asesorPlaceholders})`);
      queryParams.push(...asesor);
    }
    
    // Filtro por unidad de negocio
    if (unidadNegocio && unidadNegocio.trim()) {
      whereConditions.push(`orders.unidad_negocio = ?`);
      queryParams.push(unidadNegocio.trim());
    }
    
    // Filtro por No. Pedido (consecutivo) - BÚSQUEDA EXACTA
    if (req.query.noPedido && req.query.noPedido.toString().trim()) {
      whereConditions.push(`orders.consecutivo = ?`);
      queryParams.push(req.query.noPedido.toString().trim());
    }
    
    // Filtro por centro de costo (selección múltiple)
    if (centroCosto) {
      // Normalizar a array si viene como string o número único
      const centroCostoArray = Array.isArray(centroCosto) ? centroCosto : [centroCosto];
      if (centroCostoArray.length > 0) {
        const centroCostoPlaceholders = centroCostoArray.map(() => '?').join(',');
        whereConditions.push(`orders.centro_costo IN (${centroCostoPlaceholders})`);
        // Convertir a enteros
        queryParams.push(...centroCostoArray.map(id => parseInt(id)));
      }
    }
    
    // Filtro por enviado a SAG
    if (enviadoSAG && enviadoSAG.toString().trim()) {
      whereConditions.push(`orders.sended_to_sag = ?`);
      queryParams.push(parseInt(enviadoSAG));
    }
    
    // Filtro por estado SAG (selección múltiple)
    if (estadoSAG && Array.isArray(estadoSAG) && estadoSAG.length > 0) {
      const estadoSAGPlaceholders = estadoSAG.map(() => '?').join(',');
      whereConditions.push(`orders.estado_sag IN (${estadoSAGPlaceholders})`);
      queryParams.push(...estadoSAG);
    }
    
    // Filtro por rango de fechas
    if (dateFrom && dateFrom.trim()) {
      whereConditions.push(`DATE(orders.created_at) >= ?`);
      queryParams.push(dateFrom.trim());
    }
    
    if (dateTo && dateTo.trim()) {
      whereConditions.push(`DATE(orders.created_at) <= ?`);
      queryParams.push(dateTo.trim());
    }
    
    // Agregar condición para filtrar por group (solo pedidos de tienda, no proyectos)
    whereConditions.push(`orders.group <> 'Proyectos'`);
    
    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
    
    // Consulta principal
    const ordersQuery = `
      SELECT 
        orders.id,
        orders.consecutivo,
        orders.quote_id,
        COALESCE(clients.nombre, 'Cliente no encontrado') as cliente,
        COALESCE(orders.total, 0) as total,
        orders.created_at,
        orders.fecha_entrega,
        COALESCE(users.full_name, 'Usuario no encontrado') as creado_por,
        orders.unidad_negocio,
        COALESCE(cost_center.nombre, 'N/A') as centro_costo,
        orders.estado,
        COALESCE(order_status.estado, 'N/A') as estado_nombre,
        orders.pedido,
        COALESCE(orders.sended_to_sag, 0) as sended_to_sag,
        COALESCE(orders.estado_sag, 'N/A') as estado_sag
      FROM orders
      LEFT JOIN clients ON clients.id = orders.client_id
      LEFT JOIN users ON users.id = orders.created_by
      LEFT JOIN cost_center ON cost_center.id = orders.centro_costo
      LEFT JOIN order_status ON order_status.id = orders.estado
      ${whereClause}
      ORDER BY orders.created_at DESC
      LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
    `;
    
    const orders = await query(ordersQuery, queryParams);
    
    // Consulta para contar total
    const countQuery = `
      SELECT COUNT(*) as total
      FROM orders
      LEFT JOIN clients ON clients.id = orders.client_id
      LEFT JOIN users ON users.id = orders.created_by
      LEFT JOIN cost_center ON cost_center.id = orders.centro_costo
      LEFT JOIN order_status ON order_status.id = orders.estado
      ${whereClause}
    `;
    
    const countResult = await query(countQuery, queryParams);
    const total = countResult[0].total;
    const pages = Math.ceil(total / limit);
    
    res.json({
      success: true,
      data: orders,
      pagination: {
        page: parseInt(page),
        pages,
        total,
        limit: parseInt(limit)
      }
    });
    
  } catch (error) {
    console.error('Error obteniendo pedidos:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo pedidos',
      error: error.message
    });
  }
}

// Obtener estadísticas de pedidos
export async function getStats(req, res) {
  try {
    const {
      search = '',
      cliente,
      asesor,
      unidadNegocio,
      centroCosto,
      enviadoSAG,
      estadoSAG,
      dateFrom,
      dateTo
    } = req.query;
    
    // Construir condiciones WHERE (igual que en getOrders)
    let whereConditions = [];
    let queryParams = [];
    
    // Búsqueda general
    if (search && search.trim()) {
      whereConditions.push(`(
        orders.id LIKE ? OR 
        orders.consecutivo LIKE ? OR
        clients.nombre LIKE ? OR 
        users.full_name LIKE ? OR
        orders.unidad_negocio LIKE ? OR
        cost_center.nombre LIKE ? OR
        order_status.estado LIKE ?
      )`);
      const searchPattern = `%${search.trim()}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }
    
    // Filtro por cliente
    if (cliente && Array.isArray(cliente) && cliente.length > 0) {
      const clientePlaceholders = cliente.map(() => '?').join(',');
      whereConditions.push(`orders.client_id IN (${clientePlaceholders})`);
      queryParams.push(...cliente);
    }
    
    // Filtro por asesor
    if (asesor && Array.isArray(asesor) && asesor.length > 0) {
      const asesorPlaceholders = asesor.map(() => '?').join(',');
      whereConditions.push(`orders.created_by IN (${asesorPlaceholders})`);
      queryParams.push(...asesor);
    }
    
    // Filtro por unidad de negocio
    if (unidadNegocio && unidadNegocio.trim()) {
      whereConditions.push(`orders.unidad_negocio = ?`);
      queryParams.push(unidadNegocio.trim());
    }
    
    // Filtro por No. Pedido (consecutivo) - BÚSQUEDA EXACTA
    if (req.query.noPedido && req.query.noPedido.toString().trim()) {
      whereConditions.push(`orders.consecutivo = ?`);
      queryParams.push(req.query.noPedido.toString().trim());
    }
    
    // Filtro por centro de costo
    if (centroCosto) {
      // Normalizar a array si viene como string o número único
      const centroCostoArray = Array.isArray(centroCosto) ? centroCosto : [centroCosto];
      if (centroCostoArray.length > 0) {
        const centroCostoPlaceholders = centroCostoArray.map(() => '?').join(',');
        whereConditions.push(`orders.centro_costo IN (${centroCostoPlaceholders})`);
        // Convertir a enteros
        queryParams.push(...centroCostoArray.map(id => parseInt(id)));
      }
    }
    
    // Filtro por enviado a SAG
    if (enviadoSAG && enviadoSAG.toString().trim()) {
      whereConditions.push(`orders.sended_to_sag = ?`);
      queryParams.push(parseInt(enviadoSAG));
    }
    
    // Filtro por estado SAG
    if (estadoSAG && Array.isArray(estadoSAG) && estadoSAG.length > 0) {
      const estadoSAGPlaceholders = estadoSAG.map(() => '?').join(',');
      whereConditions.push(`orders.estado_sag IN (${estadoSAGPlaceholders})`);
      queryParams.push(...estadoSAG);
    }
    
    // Filtro por rango de fechas
    if (dateFrom && dateFrom.trim()) {
      whereConditions.push(`DATE(orders.created_at) >= ?`);
      queryParams.push(dateFrom.trim());
    }
    
    if (dateTo && dateTo.trim()) {
      whereConditions.push(`DATE(orders.created_at) <= ?`);
      queryParams.push(dateTo.trim());
    }
    
    // Filtro por group
    whereConditions.push(`orders.group <> 'Proyectos'`);
    
    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
    
    const statsQuery = `
      SELECT 
        COUNT(CASE WHEN orders.estado <> 4 THEN 1 END) as total,
        COALESCE(SUM(CASE WHEN orders.estado <> 4 THEN orders.total ELSE 0 END), 0) as totalValor,
        COUNT(CASE WHEN orders.sended_to_sag = 0 AND orders.estado <> 4 THEN 1 END) as pendientes,
        COALESCE(SUM(CASE WHEN orders.sended_to_sag = 0 AND orders.estado <> 4 THEN orders.total ELSE 0 END), 0) as pendientesValor,
        COUNT(CASE WHEN orders.estado_sag IN ('TRAMITE', 'SIN_TRAMITAR', 'FACTURADO_PARCIAL') AND orders.estado <> 4 THEN 1 END) as enProceso,
        COALESCE(SUM(CASE WHEN orders.estado_sag IN ('TRAMITE', 'SIN_TRAMITAR', 'FACTURADO_PARCIAL') AND orders.estado <> 4 THEN orders.total ELSE 0 END), 0) as enProcesoValor,
        COUNT(CASE WHEN orders.estado_sag = 'FACTURADO_COMPLETO' AND orders.estado <> 4 THEN 1 END) as facturados,
        COALESCE(SUM(CASE WHEN orders.estado_sag = 'FACTURADO_COMPLETO' AND orders.estado <> 4 THEN orders.total ELSE 0 END), 0) as facturadosValor
      FROM orders
      LEFT JOIN clients ON clients.id = orders.client_id
      LEFT JOIN users ON users.id = orders.created_by
      LEFT JOIN cost_center ON cost_center.id = orders.centro_costo
      LEFT JOIN order_status ON order_status.id = orders.estado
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

// Convertir cotización a pedido
export async function convertQuoteToOrder(req, res) {
  const connection = await pool.getConnection();
  
  try {
    const { id: quoteId } = req.params;
    
    console.log('🚀 Convirtiendo cotización a pedido:', quoteId);
    
    await connection.beginTransaction();
    
    // Obtener datos de la cotización con el nombre de la ciudad
    const quoteQuery = `
      SELECT q.*, c.name as ciudad_name
      FROM quotes q
      LEFT JOIN cities c ON c.dane_code = q.ciudad
      WHERE q.id = ?
    `;
    const quotes = await connection.query(quoteQuery, [quoteId]);
    
    if (quotes[0].length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Cotización no encontrada'
      });
    }
    
    const quote = quotes[0][0];
    
    // Verificar que no esté ya convertida
    if (quote.converted_to_order) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Esta cotización ya fue convertida a pedido'
      });
    }
    
    // 1. Obtener el último consecutivo + 1 (excluyendo Proyectos)
    const consecutivoQuery = `
      SELECT COALESCE(MAX(CAST(consecutivo AS UNSIGNED)), 0) + 1 as nuevo_consecutivo
      FROM orders
      WHERE \`group\` <> 'Proyectos' OR \`group\` IS NULL
    `;
    const consecutivoResult = await connection.query(consecutivoQuery);
    const nuevoConsecutivo = consecutivoResult[0][0].nuevo_consecutivo;
    
    console.log('🔢 Nuevo consecutivo:', nuevoConsecutivo);
    
    // 2. Obtener dane_code de la ciudad
    let daneCode = quote.ciudad; // Por defecto usar el que viene de la cotización
    
    // Si la ciudad en la cotización es un nombre en vez de dane_code, buscarlo
    if (quote.ciudad_name) {
      // La cotización ya tiene dane_code correcto, usarlo directamente
      daneCode = quote.ciudad;
    } else if (quote.ciudad && isNaN(quote.ciudad)) {
      // Si la ciudad es un nombre (string no numérico), buscar el dane_code
      const cityQuery = `SELECT dane_code FROM cities WHERE name = ? LIMIT 1`;
      const cityResult = await connection.query(cityQuery, [quote.ciudad]);
      if (cityResult[0].length > 0) {
        daneCode = cityResult[0][0].dane_code;
      }
    }
    
    console.log('🌆 Ciudad DANE code:', daneCode);
    
    // 3. Calcular fecha de entrega (fecha actual Colombia + tiempo_entrega días)
    const tiempoEntrega = parseInt(quote.tiempo_entrega) || 0;
    // Calcular en hora de Colombia (UTC-5)
    const fechaEntregaQuery = `
      SELECT DATE_ADD(CONVERT_TZ(NOW(), '+00:00', '-05:00'), INTERVAL ? DAY) as fecha_entrega
    `;
    const fechaEntregaResult = await connection.query(fechaEntregaQuery, [tiempoEntrega]);
    const fechaEntrega = fechaEntregaResult[0][0].fecha_entrega;
    
    console.log('📅 Fecha entrega calculada:', fechaEntrega, '(hoy +', tiempoEntrega, 'días)');
    
    // 4. Crear el pedido en la tabla orders con hora de Colombia
    const insertOrderQuery = `
      INSERT INTO orders (
        consecutivo,
        quote_id,
        client_id,
        created_by,
        updated_by,
        created_at,
        updated_at,
        tipo_inmueble_id,
        unidad_negocio,
        centro_costo,
        forma_pago,
        tiempo_entrega,
        direccion_entrega,
        ciudad,
        nota_despacho,
        subtotal,
        flete,
        descuento,
        descuento_value,
        subtotal_con_descuento,
        iva,
        total,
        estado,
        version,
        fecha_vencimiento,
        sended_to_sag,
        fecha_entrega,
        pedido,
        \`group\`
      ) VALUES (
        ?, ?, ?, ?, ?, 
        CONVERT_TZ(NOW(), '+00:00', '-05:00'), 
        CONVERT_TZ(NOW(), '+00:00', '-05:00'), 
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, 0, ?, 'T', 'Tienda'
      )
    `;
    
    const insertResult = await connection.execute(insertOrderQuery, [
      nuevoConsecutivo,
      quoteId,
      quote.client_id,
      req.user.id,
      req.user.id,
      quote.tipo_inmueble_id,
      quote.unidad_negocio,
      quote.centro_costo,
      quote.forma_pago,
      quote.tiempo_entrega,
      quote.direccion_entrega,
      daneCode,  // Usar dane_code en lugar del nombre
      quote.nota_despacho,
      quote.subtotal,
      quote.flete,
      quote.descuento,
      quote.descuento_value,
      quote.subtotal_con_descuento,
      quote.iva,
      quote.total,
      quote.fecha_vencimiento,  // Traer fecha_vencimiento de la cotización
      fechaEntrega  // Fecha entrega calculada
    ]);
    
    const orderId = insertResult[0].insertId;
    
    console.log('📦 Pedido creado con ID:', orderId, 'y consecutivo:', nuevoConsecutivo);
    
    // DUPLICAR productos de model_has_products con nueva relación
    const productsQuery = `
      SELECT *
      FROM model_has_products
      WHERE model_id = ?
        AND model_type = 'App\\\\Models\\\\Quote\\\\Quote'
        AND deleted_at IS NULL
      ORDER BY 
        CASE WHEN componente IS NULL THEN 0 ELSE 1 END,
        id ASC
    `;
    const products = await connection.query(productsQuery, [quoteId]);
    
    console.log(`📦 Productos encontrados en cotización: ${products[0].length}`);
    
    if (products[0].length > 0) {
      const insertProductQuery = `
        INSERT INTO model_has_products (
          model_type,
          model_id,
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
          posicion
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      
      let productosInsertados = 0;
      
      for (const product of products[0]) {
        await connection.execute(insertProductQuery, [
          'App\\Models\\Order\\Order',  // Nuevo model_type (2 barras, no 4)
          nuevoConsecutivo,              // Usar consecutivo del pedido
          product.product_id,
          product.componente,
          product.espacio_id,
          product.codigo_producto,
          product.descripcion_producto,
          product.observaciones,
          product.cantidad,
          product.precio,
          product.descuento,
          product.valor_descuento,
          product.codigo_grupo,
          product.grupo,
          product.posicion
        ]);
        productosInsertados++;
      }
      
      console.log(`✅ ${productosInsertados} productos duplicados en model_has_products con relación al pedido ${nuevoConsecutivo}`);
    }
    
    // Marcar cotización como convertida (con hora de Colombia)
    const updateQuoteQuery = `
      UPDATE quotes 
      SET converted_to_order = TRUE, estado = 2, updated_at = CONVERT_TZ(NOW(), '+00:00', '-05:00')
      WHERE id = ?
    `;
    await connection.execute(updateQuoteQuery, [quoteId]);
    
    await connection.commit();
    
    console.log('✅ Cotización convertida a pedido exitosamente');
    console.log('📦 Resumen del pedido creado:', {
      consecutivo: nuevoConsecutivo,
      order_id: orderId,
      quote_id: quoteId,
      ciudad_dane_code: daneCode,
      fecha_entrega: fechaEntrega,
      sended_to_sag: 0,
      pedido: 'T',
      group: 'Tienda'
    });
    
    res.json({
      success: true,
      message: 'Cotización convertida a pedido exitosamente',
      data: {
        order_id: orderId,
        quote_id: parseInt(quoteId),
        consecutivo: nuevoConsecutivo
      }
    });
    
  } catch (error) {
    await connection.rollback();
    console.error('Error convirtiendo cotización a pedido:', error);
    res.status(500).json({
      success: false,
      message: 'Error convirtiendo cotización a pedido',
      error: error.message
    });
  } finally {
    connection.release();
  }
}

// Obtener un pedido específico
export async function getOrder(req, res) {
  try {
    const { id } = req.params;
    
    const orderQuery = `
      SELECT 
        orders.*,
        clients.nombre as cliente_nombre,
        clients.documento as cliente_documento,
        users.full_name as creado_por_nombre
      FROM orders
      LEFT JOIN clients ON orders.client_id = clients.id
      LEFT JOIN users ON orders.created_by = users.id
      WHERE orders.id = ?
    `;
    
    const orders = await query(orderQuery, [id]);
    
    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pedido no encontrado'
      });
    }
    
    // Debug: Ver qué campos tiene el pedido
    console.log('📦 Pedido obtenido:', {
      id: orders[0].id,
      consecutivo: orders[0].consecutivo,
      unidad_negocio: orders[0].unidad_negocio,
      tipo_referidos: orders[0].tipo_referidos,
      ciudad: orders[0].ciudad,
      ciudad_entrega: orders[0].ciudad_entrega,
      referido: orders[0].referido
    });
    
    res.json({
      success: true,
      data: orders[0]
    });
    
  } catch (error) {
    console.error('Error obteniendo pedido:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo pedido',
      error: error.message
    });
  }
}

// Obtener productos de un pedido
export async function getOrderProducts(req, res) {
  try {
    const { id } = req.params;
    
    console.log('📦 [PRODUCTOS PEDIDO] Obteniendo productos para pedido:', id);
    
    // Obtener el consecutivo del pedido
    const orderQuery = `SELECT consecutivo FROM orders WHERE id = ?`;
    const orderResult = await query(orderQuery, [id]);
    
    if (orderResult.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pedido no encontrado'
      });
    }
    
    const consecutivo = orderResult[0].consecutivo;
    console.log('📋 [PRODUCTOS PEDIDO] Consecutivo del pedido:', consecutivo);
    
    // Obtener productos desde model_has_products usando el consecutivo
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
        AND mhp.model_type = 'App\\\\Models\\\\Order\\\\Order'
        AND mhp.deleted_at IS NULL
      ORDER BY 
        COALESCE(mhp.espacio_id, 999999) ASC,
        COALESCE(mhp.posicion, 999999) ASC,
        CASE WHEN mhp.componente IS NULL THEN 0 ELSE 1 END,
        mhp.id ASC
    `;
    
    console.log('🔍 [PRODUCTOS PEDIDO] Buscando productos con:', { consecutivo, model_type: 'App\\Models\\Order\\Order' });
    
    const products = await query(productsQuery, [consecutivo]);
    
    console.log('📦 [PRODUCTOS PEDIDO] Total productos encontrados:', products.length);
    
    // CLASIFICAR productos en PADRES e HIJOS (igual que en cotizaciones)
    const parentProducts = products.filter(p => p.componente === null);
    const childProducts = products.filter(p => p.componente !== null);
    
    console.log(`📊 [PRODUCTOS PEDIDO] Productos separados: ${parentProducts.length} padres, ${childProducts.length} hijos`);
    
    // ORGANIZAR hijos bajo sus padres
    const childrenMap = new Map();
    childProducts.forEach(child => {
      const parentKey = child.componente; // componente = product_id del padre
      if (!childrenMap.has(parentKey)) {
        childrenMap.set(parentKey, []);
      }
      childrenMap.get(parentKey).push(child);
    });
    
    // AGRUPAR por ESPACIOS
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
      
      // Agregar el producto padre con sus hijos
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
        descuento: parent.descuento,
        valor_descuento: parent.valor_descuento,
        codigo_grupo: parent.codigo_grupo,
        grupo: parent.grupo,
        posicion: parent.posicion,
        componentes: (childrenMap.get(parent.product_id) || []).map(child => ({
          id: child.id,
          product_id: child.product_id,
          espacio_id: child.espacio_id,
          espacio: child.espacio_nombre,
          codigo: child.codigo_producto,
          descripcion: child.descripcion_producto,
          nota: child.observaciones,
          cantidad: child.cantidad,
          precio: child.precio,
          descuento: child.descuento,
          valor_descuento: child.valor_descuento,
          codigo_grupo: child.codigo_grupo,
          grupo: child.grupo,
          posicion: child.posicion
        }))
      };
      
      espaciosMap.get(espacioId).productos.push(productData);
    });
    
    // Convertir a array y ordenar
    const organizedProducts = Array.from(espaciosMap.values())
      .sort((a, b) => {
        if (a.espacio_id === null && b.espacio_id === null) return 0;
        if (a.espacio_id === null) return 1;
        if (b.espacio_id === null) return -1;
        return a.espacio_id - b.espacio_id;
      })
      .map(espacio => ({
        ...espacio,
        productos: espacio.productos.sort((a, b) => {
          const posA = a.posicion || 999999;
          const posB = b.posicion || 999999;
          return posA - posB;
        })
      }));
    
    console.log('📦 [PRODUCTOS PEDIDO] Productos organizados por espacio:', organizedProducts.length, 'espacios');
    
    res.json({
      success: true,
      data: organizedProducts
    });
    
  } catch (error) {
    console.error('Error obteniendo productos del pedido:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo productos del pedido',
      error: error.message
    });
  }
}

// Actualizar estado del pedido
export async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params;
    const { estado, numero_guia, transportadora, fecha_entrega_real } = req.body;
    
    const updateQuery = `
      UPDATE orders 
      SET 
        estado = ?,
        pedido = ?,
        updated_by = ?,
        updated_at = NOW()
      WHERE id = ?
    `;
    
    const result = await query(updateQuery, [
      estado,
      numero_guia || null,
      req.user.id,
      id
    ]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pedido no encontrado'
      });
    }
    
    res.json({
      success: true,
      message: 'Estado del pedido actualizado exitosamente'
    });
    
  } catch (error) {
    console.error('Error actualizando estado del pedido:', error);
    res.status(500).json({
      success: false,
      message: 'Error actualizando estado del pedido',
      error: error.message
    });
  }
}

// Obtener opciones para filtros
export async function getFilterOptions(req, res) {
  try {
    // Obtener clientes que tienen pedidos
    const clientesQuery = `
      SELECT DISTINCT clients.id, clients.nombre 
      FROM clients
      INNER JOIN orders ON orders.client_id = clients.id
      WHERE orders.group <> 'Proyectos'
      ORDER BY clients.nombre ASC
    `;
    const clientes = await query(clientesQuery);
    
    // Obtener asesores (usuarios que han creado pedidos)
    const asesoresQuery = `
      SELECT DISTINCT users.id, users.full_name 
      FROM users
      INNER JOIN orders ON orders.created_by = users.id
      WHERE orders.group <> 'Proyectos'
      ORDER BY users.full_name ASC
    `;
    const asesores = await query(asesoresQuery);
    
    // Obtener centros de costo únicos que están en pedidos
    const centrosCostoQuery = `
      SELECT cost_center.id, cost_center.nombre, COUNT(DISTINCT orders.id) as order_count
      FROM cost_center
      INNER JOIN orders ON orders.centro_costo = cost_center.id
      WHERE orders.group <> 'Proyectos'
      GROUP BY cost_center.id, cost_center.nombre
      ORDER BY cost_center.nombre ASC
    `;
    const centrosCosto = await query(centrosCostoQuery);
    console.log(`📊 Centros de costo encontrados: ${centrosCosto.length}`);
    
    // Obtener unidades de negocio y transformarlas
    const unidadesNegocioQuery = `
      SELECT DISTINCT unidad_negocio 
      FROM orders 
      WHERE unidad_negocio IS NOT NULL AND unidad_negocio != '' AND orders.group <> 'Proyectos'
      ORDER BY unidad_negocio ASC
    `;
    const unidadesNegocioResult = await query(unidadesNegocioQuery);
    const unidadesNegocio = unidadesNegocioResult.map(row => {
      // Transformar L -> Lumen, F -> Fokuss
      if (row.unidad_negocio === 'L') return 'Lumen';
      if (row.unidad_negocio === 'F') return 'Fokuss';
      return row.unidad_negocio;
    });
    
    // Obtener estados SAG únicos
    const estadosSAGQuery = `
      SELECT DISTINCT estado_sag 
      FROM orders 
      WHERE estado_sag IS NOT NULL AND estado_sag != '' AND estado_sag != 'N/A' AND orders.group <> 'Proyectos'
      ORDER BY estado_sag ASC
    `;
    const estadosSAGResult = await query(estadosSAGQuery);
    const estadosSAG = estadosSAGResult.map(row => row.estado_sag);
    
    res.json({
      success: true,
      data: {
        clientes: clientes || [],
        asesores: asesores || [],
        centrosCosto: centrosCosto || [],
        unidadesNegocio: unidadesNegocio || [],
        estadosSAG: estadosSAG || []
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

// Actualizar un pedido
export async function updateOrder(req, res) {
  const connection = await pool.getConnection();
  
  try {
    const { id } = req.params;
    const {
      client_id,
      fecha_entrega,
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
      products = [],
      financialData = {}
    } = req.body;

    // Validaciones
    if (!client_id) {
      return res.status(400).json({
        success: false,
        message: 'El cliente es requerido'
      });
    }

    if (!products || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Debe agregar al menos un producto al pedido'
      });
    }

    await connection.beginTransaction();

    // Calcular valores financieros
    const subtotal = products.reduce((sum, product) => {
      const productTotal = parseFloat(product.cantidad) * parseFloat(product.precio);
      return sum + productTotal;
    }, 0);

    const descuentoCalculadoDesdeProductos = products.reduce((sum, product) => {
      const precioOriginal = parseFloat(product.precio) * parseFloat(product.cantidad);
      const descuentoProducto = precioOriginal * (parseFloat(product.descuento) || 0);
      return sum + descuentoProducto;
    }, 0);

    const flete = parseFloat(financialData.flete) || 0;
    const descuentoValue = Math.round(descuentoCalculadoDesdeProductos * 100) / 100;
    const descuentoPorcentaje = subtotal > 0 ? Math.round((descuentoValue / subtotal) * 1000) / 1000 : 0;
    const subtotalConDescuento = Math.round((subtotal - descuentoValue) * 100) / 100;
    const iva = Math.round((subtotalConDescuento + flete) * 0.19 * 100) / 100;
    const totalFinal = Math.round((subtotalConDescuento + flete + iva) * 100) / 100;

    // Actualizar pedido
    const updateQuery = `
      UPDATE orders SET
        client_id = ?,
        fecha_entrega = ?,
        unidad_negocio = ?,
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
        updated_by = ?,
        updated_at = NOW()
      WHERE id = ?
    `;

    const updateParams = [
      client_id,
      fecha_entrega,
      unidad_negocio,
      centro_costo,
      forma_pago,
      tiempo_entrega,
      direccion_entrega,
      ciudad_entrega,
      tipo_inmueble,
      descuentoPorcentaje,
      descuentoValue,
      nota_despacho ?? null,
      subtotal,
      flete,
      subtotalConDescuento,
      iva,
      totalFinal,
      req.user.id,
      id
    ];

    const updateResult = await connection.execute(updateQuery, updateParams);
    
    if (updateResult[0].affectedRows === 0) {
      throw new Error('Pedido no encontrado');
    }

    // Eliminar productos existentes
    await connection.execute('DELETE FROM products_orders_store WHERE order_id = ?', [id]);

    // Insertar productos actualizados
    if (products && products.length > 0) {
      const productInsertQuery = `
        INSERT INTO products_orders_store (
          order_id,
          parent_id,
          product_code,
          product_name,
          notes,
          quantity,
          unit_price,
          total_price,
          descuento,
          created_by,
          updated_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      for (const product of products) {
        const productTotal = parseFloat(product.cantidad) * parseFloat(product.precio);
        
        const [parentResult] = await connection.execute(productInsertQuery, [
          id,
          null,
          product.codigo,
          product.descripcion,
          product.nota ?? null,
          parseFloat(product.cantidad),
          parseFloat(product.precio),
          productTotal,
          parseFloat(product.descuento) || 0,
          req.user.id,
          req.user.id
        ]);

        const parentId = parentResult.insertId;

        // Guardar componentes hijos
        if (product.componentes && product.componentes.length > 0) {
          for (const componente of product.componentes) {
            const componenteTotal = parseFloat(componente.cantidad) * parseFloat(componente.precio);
            
            await connection.execute(productInsertQuery, [
              id,
              parentId,
              componente.codigo,
              componente.descripcion,
              componente.nota ?? null,
              parseFloat(componente.cantidad),
              parseFloat(componente.precio),
              componenteTotal,
              parseFloat(componente.descuento) || 0,
              req.user.id,
              req.user.id
            ]);
          }
        }
      }
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Pedido actualizado exitosamente'
    });
    
  } catch (error) {
    await connection.rollback();
    console.error('Error actualizando pedido:', error);
    res.status(500).json({
      success: false,
      message: 'Error actualizando pedido',
      error: error.message
    });
  } finally {
    connection.release();
  }
}

// Exportar pedidos a Excel
export async function exportOrders(req, res) {
  try {
    const { 
      search = '', 
      cliente = '', 
      asesor = '', 
      unidadNegocio = '', 
      centroCosto = '', 
      enviadoSAG = '',
      estadoSAG = '',
      dateFrom = '',
      dateTo = ''
    } = req.query;
    
    // Construir condiciones WHERE (reutilizar lógica de getOrders)
    let whereConditions = [];
    let queryParams = [];
    
    // Búsqueda general
    if (search && typeof search === 'string' && search.trim()) {
      whereConditions.push(`(
        orders.id LIKE ? OR 
        orders.consecutivo LIKE ? OR
        clients.nombre LIKE ? OR 
        users.full_name LIKE ? OR 
        orders.unidad_negocio LIKE ? OR 
        cost_center.nombre LIKE ? OR
        orders.estado_sag LIKE ?
      )`);
      const searchPattern = `%${search.trim()}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }
    
    if (cliente && cliente.length > 0) {
      const clientePlaceholders = cliente.map(() => '?').join(',');
      whereConditions.push(`orders.client_id IN (${clientePlaceholders})`);
      queryParams.push(...cliente);
    }
    
    if (asesor && asesor.length > 0) {
      const asesorPlaceholders = asesor.map(() => '?').join(',');
      whereConditions.push(`orders.created_by IN (${asesorPlaceholders})`);
      queryParams.push(...asesor);
    }
    
    if (unidadNegocio) {
      whereConditions.push('orders.unidad_negocio = ?');
      queryParams.push(unidadNegocio);
    }
    
    // Filtro por No. Pedido (consecutivo) - BÚSQUEDA EXACTA
    if (req.query.noPedido && req.query.noPedido.toString().trim()) {
      whereConditions.push(`orders.consecutivo = ?`);
      queryParams.push(req.query.noPedido.toString().trim());
    }
    
    if (centroCosto && centroCosto.length > 0) {
      const centroCostoPlaceholders = centroCosto.map(() => '?').join(',');
      whereConditions.push(`orders.centro_costo IN (${centroCostoPlaceholders})`);
      queryParams.push(...centroCosto);
    }
    
    if (enviadoSAG !== '') {
      whereConditions.push('orders.sended_to_sag = ?');
      queryParams.push(enviadoSAG === 'true' || enviadoSAG === '1' ? 1 : 0);
    }
    
    if (estadoSAG && estadoSAG.length > 0) {
      const estadoSAGPlaceholders = estadoSAG.map(() => '?').join(',');
      whereConditions.push(`orders.estado_sag IN (${estadoSAGPlaceholders})`);
      queryParams.push(...estadoSAG);
    }
    
    if (dateFrom) {
      whereConditions.push('DATE(orders.created_at) >= ?');
      queryParams.push(dateFrom);
    }
    
    if (dateTo) {
      whereConditions.push('DATE(orders.created_at) <= ?');
      queryParams.push(dateTo);
    }
    
    // Excluir pedidos de proyectos
    whereConditions.push("orders.group <> 'Proyectos'");
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    // Limitar exportación a máximo 10,000 registros por seguridad
    const countSql = `
      SELECT COUNT(*) as total 
      FROM orders 
      LEFT JOIN clients ON orders.client_id = clients.id 
      LEFT JOIN users ON orders.created_by = users.id 
      LEFT JOIN cost_center ON orders.centro_costo = cost_center.id 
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
        orders.consecutivo as 'Consecutivo',
        orders.id as 'ID Pedido',
        orders.quote_id as 'ID Cotización',
        clients.nombre as 'Cliente',
        clients.documento as 'Documento Cliente',
        users.full_name as 'Asesor',
        orders.unidad_negocio as 'Unidad de Negocio',
        cost_center.nombre as 'Centro de Costo',
        CASE 
          WHEN orders.sended_to_sag = 1 THEN 'Sí'
          ELSE 'No'
        END as 'Enviado a SAG',
        COALESCE(orders.estado_sag, 'Sin enviar') as 'Estado SAG',
        orders.subtotal as 'Subtotal',
        orders.descuento_value as 'Descuento',
        orders.iva as 'IVA',
        orders.total as 'Valor Total',
        DATE_FORMAT(orders.fecha_entrega, '%d/%m/%Y') as 'Fecha Entrega',
        DATE_FORMAT(orders.created_at, '%d/%m/%Y %H:%i') as 'Fecha Creación',
        DATE_FORMAT(orders.updated_at, '%d/%m/%Y %H:%i') as 'Última Actualización'
      FROM orders 
      LEFT JOIN clients ON orders.client_id = clients.id 
      LEFT JOIN users ON orders.created_by = users.id 
      LEFT JOIN cost_center ON orders.centro_costo = cost_center.id 
      ${whereClause}
      ORDER BY orders.consecutivo DESC, orders.created_at DESC
    `;
    
    const orders = await query(exportSql, queryParams);
    
    // Crear libro de trabajo Excel
    const workbook = XLSX.utils.book_new();
    
    // Hoja principal con datos de pedidos
    const worksheet = XLSX.utils.json_to_sheet(orders);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Pedidos');
    
    // Hoja de metadatos
    const metadata = [
      ['Reporte de Pedidos Tienda - Fokuss CRM'],
      [''],
      ['Fecha de Generación:', new Date().toLocaleString('es-ES')],
      ['Total de Registros:', orders.length],
      [''],
      ['Filtros Aplicados:'],
      ['Búsqueda:', search || 'Ninguna'],
      ['Cliente:', cliente || 'Todos'],
      ['Asesor:', asesor || 'Todos'],
      ['Unidad de Negocio:', unidadNegocio || 'Todas'],
      ['Centro de Costo:', centroCosto || 'Todos'],
      ['Enviado a SAG:', enviadoSAG === 'true' || enviadoSAG === '1' ? 'Sí' : enviadoSAG === 'false' || enviadoSAG === '0' ? 'No' : 'Todos'],
      ['Estado SAG:', estadoSAG || 'Todos'],
      ['Fecha Desde:', dateFrom || 'No especificada'],
      ['Fecha Hasta:', dateTo || 'No especificada']
    ];
    
    const metadataWorksheet = XLSX.utils.aoa_to_sheet(metadata);
    XLSX.utils.book_append_sheet(workbook, metadataWorksheet, 'Información');
    
    // Generar buffer del archivo Excel
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    // Configurar headers para descarga
    const filename = `Pedidos_Tienda_Fokuss_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', excelBuffer.length);
    
    // Enviar archivo
    res.send(excelBuffer);
    
  } catch (error) {
    console.error('Error exporting orders:', error);
    res.status(500).json({ message: 'Error al exportar pedidos' });
  }
}
