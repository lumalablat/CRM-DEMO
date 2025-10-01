import { query } from '../config/db.js';

// Obtener datos históricos para gráfico de línea de tiempo
export async function getTimelineData(req, res) {
  try {
    const { dateFrom, dateTo, monthsBack = 6 } = req.query;
    
    // Calcular rango de fechas
    let startDate, endDate;
    if (dateFrom && dateTo) {
      startDate = dateFrom;
      endDate = dateTo;
    } else {
      // Por defecto últimos X meses
      endDate = new Date().toISOString().split('T')[0];
      const monthsAgo = new Date();
      monthsAgo.setMonth(monthsAgo.getMonth() - parseInt(monthsBack));
      startDate = monthsAgo.toISOString().split('T')[0];
    }
    
    // Query para obtener datos agrupados por mes
    const timelineQuery = `
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as mes,
        DATE_FORMAT(created_at, '%b %Y') as mes_label,
        'quotes' as tipo,
        COUNT(*) as cantidad,
        COALESCE(SUM(total), 0) as valor
      FROM quotes
      WHERE DATE(created_at) BETWEEN ? AND ?
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      
      UNION ALL
      
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as mes,
        DATE_FORMAT(created_at, '%b %Y') as mes_label,
        'orders' as tipo,
        COUNT(*) as cantidad,
        COALESCE(SUM(total), 0) as valor
      FROM orders
      WHERE DATE(created_at) BETWEEN ? AND ? AND orders.group <> 'Proyectos'
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      
      UNION ALL
      
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as mes,
        DATE_FORMAT(created_at, '%b %Y') as mes_label,
        'receipts' as tipo,
        COUNT(*) as cantidad,
        COALESCE(SUM(total), 0) as valor
      FROM cash_receipts
      WHERE DATE(created_at) BETWEEN ? AND ?
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      
      ORDER BY mes ASC
    `;
    
    const results = await query(timelineQuery, [
      startDate, endDate,
      startDate, endDate,
      startDate, endDate
    ]);
    
    // Transformar datos para el gráfico
    const uniqueMonths = [...new Set(results.map(r => r.mes))].sort();
    const timelineData = uniqueMonths.map(mes => {
      const mesData = results.filter(r => r.mes === mes);
      const quotesData = mesData.find(r => r.tipo === 'quotes') || { cantidad: 0, valor: 0 };
      const ordersData = mesData.find(r => r.tipo === 'orders') || { cantidad: 0, valor: 0 };
      const receiptsData = mesData.find(r => r.tipo === 'receipts') || { cantidad: 0, valor: 0 };
      
      return {
        mes: mesData[0]?.mes_label || mes,
        cotizaciones: parseInt(quotesData.cantidad),
        pedidos: parseInt(ordersData.cantidad),
        recibos: parseInt(receiptsData.cantidad),
        cotizacionesValor: parseFloat(quotesData.valor),
        pedidosValor: parseFloat(ordersData.valor),
        recibosValor: parseFloat(receiptsData.valor)
      };
    });
    
    res.json({
      success: true,
      data: timelineData
    });
    
  } catch (error) {
    console.error('Error obteniendo datos de timeline:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo datos de timeline',
      error: error.message
    });
  }
}

// Obtener distribución de cotizaciones por estado
export async function getQuotesDistribution(req, res) {
  try {
    const { dateFrom, dateTo } = req.query;
    
    let whereClause = '';
    let queryParams = [];
    
    if (dateFrom && dateTo) {
      whereClause = 'WHERE DATE(quotes.created_at) BETWEEN ? AND ?';
      queryParams = [dateFrom, dateTo];
    }
    
    const distributionQuery = `
      SELECT 
        quote_status.estado as nombre,
        COUNT(*) as cantidad,
        COALESCE(SUM(quotes.total), 0) as valor
      FROM quotes
      LEFT JOIN quote_status ON quote_status.id = quotes.estado
      ${whereClause}
      GROUP BY quotes.estado, quote_status.estado
      ORDER BY cantidad DESC
    `;
    
    const results = await query(distributionQuery, queryParams);
    
    res.json({
      success: true,
      data: results.map(r => ({
        name: r.nombre || 'Sin estado',
        value: parseInt(r.cantidad),
        valorTotal: parseFloat(r.valor)
      }))
    });
    
  } catch (error) {
    console.error('Error obteniendo distribución de cotizaciones:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo distribución de cotizaciones',
      error: error.message
    });
  }
}

// Obtener distribución de pedidos por estado SAG
export async function getOrdersDistribution(req, res) {
  try {
    const { dateFrom, dateTo } = req.query;
    
    let whereClause = 'WHERE orders.group <> "Proyectos"';
    let queryParams = [];
    
    if (dateFrom && dateTo) {
      whereClause += ' AND DATE(orders.created_at) BETWEEN ? AND ?';
      queryParams = [dateFrom, dateTo];
    }
    
    const distributionQuery = `
      SELECT 
        CASE 
          WHEN estado_sag IS NULL OR estado_sag = '' THEN 'Pendiente'
          WHEN estado_sag = 'N/A' THEN 'Pendiente'
          ELSE estado_sag
        END as nombre,
        COUNT(*) as cantidad,
        COALESCE(SUM(orders.total), 0) as valor
      FROM orders
      ${whereClause}
      GROUP BY nombre
      ORDER BY cantidad DESC
    `;
    
    const results = await query(distributionQuery, queryParams);
    
    res.json({
      success: true,
      data: results.map(r => ({
        name: r.nombre,
        value: parseInt(r.cantidad),
        valorTotal: parseFloat(r.valor)
      }))
    });
    
  } catch (error) {
    console.error('Error obteniendo distribución de pedidos:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo distribución de pedidos',
      error: error.message
    });
  }
}

// Obtener distribución por UEN
export async function getUENDistribution(req, res) {
  try {
    const { dateFrom, dateTo } = req.query;
    
    let whereClause = '';
    let queryParams = [];
    
    if (dateFrom && dateTo) {
      whereClause = 'WHERE DATE(created_at) BETWEEN ? AND ?';
      queryParams = [dateFrom, dateTo];
    }
    
    const distributionQuery = `
      SELECT 
        CASE 
          WHEN unidad_negocio = 'F' THEN 'Fokuss'
          WHEN unidad_negocio = 'L' THEN 'Lumen'
          ELSE unidad_negocio
        END as nombre,
        COUNT(*) as cotizaciones,
        0 as pedidos,
        0 as recibos,
        COALESCE(SUM(total), 0) as valor
      FROM quotes
      ${whereClause}
      GROUP BY unidad_negocio
      
      UNION ALL
      
      SELECT 
        CASE 
          WHEN unidad_negocio = 'F' THEN 'Fokuss'
          WHEN unidad_negocio = 'L' THEN 'Lumen'
          ELSE unidad_negocio
        END as nombre,
        0 as cotizaciones,
        COUNT(*) as pedidos,
        0 as recibos,
        COALESCE(SUM(total), 0) as valor
      FROM orders
      ${whereClause ? whereClause + ' AND' : 'WHERE'} orders.group <> 'Proyectos'
      GROUP BY unidad_negocio
      
      UNION ALL
      
      SELECT 
        CASE 
          WHEN cash_receipts.unidad_negocio = 'F' THEN 'Fokuss'
          WHEN cash_receipts.unidad_negocio = 'L' THEN 'Lumen'
          ELSE cash_receipts.unidad_negocio
        END as nombre,
        0 as cotizaciones,
        0 as pedidos,
        COUNT(*) as recibos,
        COALESCE(SUM(cash_receipts.total), 0) as valor
      FROM cash_receipts
      ${whereClause}
      GROUP BY cash_receipts.unidad_negocio
    `;
    
    const results = await query(distributionQuery, dateFrom && dateTo ? 
      [...queryParams, ...queryParams, ...queryParams] : []
    );
    
    // Agrupar por UEN
    const uenMap = {};
    results.forEach(r => {
      if (!uenMap[r.nombre]) {
        uenMap[r.nombre] = {
          nombre: r.nombre,
          cotizaciones: 0,
          pedidos: 0,
          recibos: 0,
          valor: 0
        };
      }
      uenMap[r.nombre].cotizaciones += parseInt(r.cotizaciones);
      uenMap[r.nombre].pedidos += parseInt(r.pedidos);
      uenMap[r.nombre].recibos += parseInt(r.recibos);
      uenMap[r.nombre].valor += parseFloat(r.valor);
    });
    
    const uenData = Object.values(uenMap).filter(item => item.nombre);
    
    res.json({
      success: true,
      data: uenData
    });
    
  } catch (error) {
    console.error('Error obteniendo distribución por UEN:', error);
    res.status(500).json({
      success: false,
      message: 'Error obteniendo distribución por UEN',
      error: error.message
    });
  }
}

