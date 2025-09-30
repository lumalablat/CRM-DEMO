import { query, default as pool } from '../config/db.js';

// Obtener pedidos de tienda con filtros y paginación
export async function getOrders(req, res) {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '',
      estado 
    } = req.query;
    
    const offset = (page - 1) * limit;
    
    // Construir condiciones WHERE
    let whereConditions = [];
    let queryParams = [];
    
    // Búsqueda general
    if (search && search.trim()) {
      whereConditions.push(`(
        orders_store.id LIKE ? OR 
        clients.nombre LIKE ? OR 
        users.full_name LIKE ?
      )`);
      const searchPattern = `%${search.trim()}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern);
    }
    
    if (estado && estado.length > 0) {
      const estadoPlaceholders = estado.map(() => '?').join(',');
      whereConditions.push(`orders_store.estado IN (${estadoPlaceholders})`);
      queryParams.push(...estado);
    }
    
    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
    
    // Consulta principal
    const ordersQuery = `
      SELECT 
        orders.id,
        orders.quote_id,
        COALESCE(clients.nombre, 'Cliente no encontrado') as cliente,
        COALESCE(orders.total, 0) as total,
        orders.created_at,
        orders.fecha_entrega,
        COALESCE(users.full_name, 'Usuario no encontrado') as creado_por,
        orders.unidad_negocio,
        orders.estado,
        orders.pedido
      FROM orders
      LEFT JOIN clients ON clients.id = orders.client_id
      LEFT JOIN users ON users.id = orders.created_by
      ${whereClause}
      ORDER BY orders.id DESC
      LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
    `;
    
    const orders = await query(ordersQuery, queryParams);
    
    // Consulta para contar total
    const countQuery = `
      SELECT COUNT(*) as total
      FROM orders
      LEFT JOIN clients ON clients.id = orders.client_id
      LEFT JOIN users ON users.id = orders.created_by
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
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN estado = 1 THEN 1 END) as pendientes,
        COUNT(CASE WHEN estado = 2 THEN 1 END) as enProceso,
        COUNT(CASE WHEN estado = 3 THEN 1 END) as enviados,
        COUNT(CASE WHEN estado = 4 THEN 1 END) as entregados,
        COALESCE(SUM(total), 0) as totalValor
      FROM orders
    `;
    
    const stats = await query(statsQuery);
    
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
    
    // Copiar productos de la cotización
    const productsQuery = `
      SELECT * FROM products_quotes WHERE quote_id = ?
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
        await connection.execute(insertProductQuery, [
          orderId,
          product.parent_id,
          product.product_code,
          product.product_name,
          product.notes,
          product.quantity,
          product.unit_price,
          product.total_price,
          product.descuento,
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
