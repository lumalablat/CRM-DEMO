import { query, default as pool } from '../config/db.js';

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
    
    // Obtener datos de la cotización
    const quoteQuery = `
      SELECT * FROM quotes WHERE id = ?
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
    
    // Crear el pedido en la tabla orders
    const insertOrderQuery = `
      INSERT INTO orders (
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
        estado
      ) VALUES (?, ?, ?, ?, NOW(), NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `;
    
    const insertResult = await connection.execute(insertOrderQuery, [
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
      quote.ciudad,
      quote.nota_despacho,
      quote.subtotal,
      quote.flete,
      quote.descuento,
      quote.descuento_value,
      quote.subtotal_con_descuento,
      quote.iva,
      quote.total
    ]);
    
    const orderId = insertResult[0].insertId;
    
    // NUEVO: Copiar productos desde model_has_products
    const productsQuery = `
      SELECT 
        mhp.*,
        s.espacio as espacio_nombre
      FROM model_has_products mhp
      LEFT JOIN spaces s ON s.id = mhp.espacio_id
      WHERE mhp.model_id = ?
        AND mhp.model_type = 'quotes'
        AND mhp.deleted_at IS NULL
      ORDER BY 
        CASE WHEN mhp.componente IS NULL THEN 0 ELSE 1 END,
        mhp.id ASC
    `;
    const products = await connection.query(productsQuery, [quoteId]);
    
    if (products[0].length > 0) {
      const insertProductQuery = `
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
      
      for (const product of products[0]) {
        // Mapear campos de model_has_products a products_orders_store
        // Determinar parent_id basado en el campo componente
        const parentId = product.componente || null;
        
        await connection.execute(insertProductQuery, [
          orderId,
          parentId,                          // parent_id (null para padres, componente para hijos)
          product.codigo_producto,           // product_code
          product.descripcion_producto,      // product_name
          product.observaciones,             // notes
          product.cantidad,                  // quantity
          product.precio,                    // unit_price
          product.cantidad * product.precio, // total_price
          product.descuento,                 // descuento
          req.user.id,
          req.user.id
        ]);
      }
    }
    
    // Marcar cotización como convertida
    const updateQuoteQuery = `
      UPDATE quotes 
      SET converted_to_order = TRUE, estado = 2, updated_at = NOW()
      WHERE id = ?
    `;
    await connection.execute(updateQuoteQuery, [quoteId]);
    
    await connection.commit();
    
    console.log('✅ Cotización convertida a pedido exitosamente');
    
    res.json({
      success: true,
      message: 'Cotización convertida a pedido exitosamente',
      data: {
        order_id: orderId,
        quote_id: parseInt(quoteId)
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
    
    const productsQuery = `
      SELECT * FROM products_orders_store
      WHERE order_id = ?
      ORDER BY parent_id ASC, created_at ASC
    `;
    
    const products = await query(productsQuery, [id]);
    
    // Organizar productos en estructura padre-hijo
    const organizedProducts = [];
    const childrenMap = new Map();
    
    const parentProducts = products.filter(p => p.parent_id === null);
    const childProducts = products.filter(p => p.parent_id !== null);
    
    childProducts.forEach(child => {
      if (!childrenMap.has(child.parent_id)) {
        childrenMap.set(child.parent_id, []);
      }
      childrenMap.get(child.parent_id).push(child);
    });
    
    parentProducts.forEach(parent => {
      organizedProducts.push({
        ...parent,
        componentes: childrenMap.get(parent.id) || []
      });
    });
    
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
