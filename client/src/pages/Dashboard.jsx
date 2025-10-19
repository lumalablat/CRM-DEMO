import { useState, useEffect } from 'react';
import { 
  FiFileText, 
  FiPackage, 
  FiDollarSign, 
  FiTrendingUp, 
  FiArrowRight,
  FiClock,
  FiCheckCircle,
  FiAlertCircle,
  FiCalendar,
  FiFilter,
  FiX
} from 'react-icons/fi';
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { demoQuotesService, demoOrdersService, demoReceiptsService } from '../services/demoApiService';
import { dashboardService } from '../services/dashboardService';
import { isDemoMode } from '../services/mockService';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState({
    dateFrom: '',
    dateTo: ''
  });
  const [activePreset, setActivePreset] = useState(null);
  const [stats, setStats] = useState({
    quotes: {
      total: 0,
      totalValor: 0,
      nuevas: 0,
      nuevasValor: 0,
      convertidas: 0,
      convertidasValor: 0,
      enProceso: 0,
      enProcesoValor: 0,
      anuladas: 0,
      anuladasValor: 0
    },
    orders: {
      total: 0,
      totalValor: 0,
      pendientes: 0,
      pendientesValor: 0,
      enProceso: 0,
      enProcesoValor: 0,
      facturados: 0,
      facturadosValor: 0
    },
    receipts: {
      total: 0,
      totalMonto: 0,
      nuevos: 0,
      nuevosMonto: 0,
      anulados: 0,
      anuladosMonto: 0
    }
  });
  const [timelineData, setTimelineData] = useState([]);
  const [quotesDistribution, setQuotesDistribution] = useState([]);
  const [ordersDistribution, setOrdersDistribution] = useState([]);
  const [uenDistribution, setUENDistribution] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, [dateFilter]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Preparar parámetros de filtro
      const filterParams = {
        dateFrom: dateFilter.dateFrom || '',
        dateTo: dateFilter.dateTo || ''
      };
      
      // Cargar estadísticas y datos de gráficos en paralelo
      let timelineResponse, quotesDistResponse, ordersDistResponse, uenDistResponse;
      
      const [
        quotesResponse, 
        ordersResponse, 
        receiptsResponse
      ] = await Promise.all([
        demoQuotesService.getStats(filterParams),
        demoOrdersService.getStats(filterParams),
        demoReceiptsService.getStats(filterParams)
      ]);

      // En modo demo, usar datos mock para los gráficos del dashboard
      if (isDemoMode()) {
        console.log('🔍 Dashboard - Modo demo detectado, usando datos mock para gráficos');
        
        // Datos mock para los gráficos
        timelineResponse = {
          data: [
            { fecha: '2024-04-01', cotizaciones: 12, pedidos: 8, recibos: 15 },
            { fecha: '2024-04-02', cotizaciones: 15, pedidos: 12, recibos: 18 },
            { fecha: '2024-04-03', cotizaciones: 8, pedidos: 6, recibos: 12 },
            { fecha: '2024-04-04', cotizaciones: 20, pedidos: 14, recibos: 22 },
            { fecha: '2024-04-05', cotizaciones: 18, pedidos: 11, recibos: 16 }
          ]
        };
        
        quotesDistResponse = {
          data: [
            { name: 'Abiertas', value: 25, count: 8 },
            { name: 'Enviadas', value: 35, count: 12 },
            { name: 'Convertidas', value: 25, count: 8 },
            { name: 'Vencidas', value: 15, count: 5 }
          ]
        };
        
        ordersDistResponse = {
          data: [
            { name: 'Pendientes', value: 30, count: 6 },
            { name: 'En Progreso', value: 45, count: 9 },
            { name: 'Entregados', value: 25, count: 5 }
          ]
        };
        
        uenDistResponse = {
          data: [
            { name: 'Tienda', value: 80, count: 24 },
            { name: 'Proyecto', value: 20, count: 6 }
          ]
        };
      } else {
        // En modo real, usar el servicio del dashboard
        [
          timelineResponse,
          quotesDistResponse,
          ordersDistResponse,
          uenDistResponse
        ] = await Promise.all([
          dashboardService.getTimelineData(filterParams),
          dashboardService.getQuotesDistribution(filterParams),
          dashboardService.getOrdersDistribution(filterParams),
          dashboardService.getUENDistribution(filterParams)
        ]);
      }

      setStats({
        quotes: quotesResponse.data || stats.quotes,
        orders: ordersResponse.data || stats.orders,
        receipts: receiptsResponse.data || stats.receipts
      });
      
      setTimelineData(timelineResponse.data || []);
      setQuotesDistribution(quotesDistResponse.data || []);
      setOrdersDistribution(ordersDistResponse.data || []);
      setUENDistribution(uenDistResponse.data || []);
    } catch (error) {
      console.error('Error cargando datos del dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value || 0);
  };

  const calculateConversionRate = () => {
    if (stats.quotes.total === 0) return 0;
    return ((stats.orders.total / stats.quotes.total) * 100).toFixed(1);
  };

  const calculatePaymentProgress = () => {
    if (stats.orders.totalValor === 0) return 0;
    return ((stats.receipts.totalMonto / stats.orders.totalValor) * 100).toFixed(1);
  };

  const applyDatePreset = (preset) => {
    const today = new Date();
    let dateFrom, dateTo;

    switch (preset) {
      case 'today':
        dateFrom = dateTo = today.toISOString().split('T')[0];
        break;
      case 'thisWeek':
        const currentDay = today.getDay();
        const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() + mondayOffset);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        const actualEndOfWeek = endOfWeek > today ? today : endOfWeek;
        dateFrom = startOfWeek.toISOString().split('T')[0];
        dateTo = actualEndOfWeek.toISOString().split('T')[0];
        break;
      case 'thisMonth':
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        const actualEndOfMonth = endOfMonth > today ? today : endOfMonth;
        dateFrom = startOfMonth.toISOString().split('T')[0];
        dateTo = actualEndOfMonth.toISOString().split('T')[0];
        break;
      case 'last3Months':
        const threeMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 3, 1);
        dateFrom = threeMonthsAgo.toISOString().split('T')[0];
        dateTo = today.toISOString().split('T')[0];
        break;
      default:
        return;
    }

    setDateFilter({ dateFrom, dateTo });
    setActivePreset(preset);
  };

  const handleClearFilters = () => {
    setDateFilter({ dateFrom: '', dateTo: '' });
    setActivePreset(null);
  };

  const hasActiveFilters = dateFilter.dateFrom || dateFilter.dateTo;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#CCFF26]"></div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      {/* Header */}
      <div className="mb-8 md:hidden">
        <h1 className="text-3xl font-bold text-[#00312D] mb-2">Dashboard de Ventas</h1>
        <p className="text-gray-600 text-lg">
          Seguimiento del flujo completo: Cotizaciones → Pedidos → Pagos
        </p>
      </div>

      {/* Filtro de Fecha */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <FiFilter className="h-5 w-5 text-gray-600 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900">Filtros</h3>
            {hasActiveFilters && (
              <span className="ml-3 inline-flex items-center px-3 py-1 text-sm font-bold text-black bg-[#CCFF26] rounded-full">
                Filtro activo
              </span>
            )}
          </div>
          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="flex items-center px-4 py-2 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
            >
              <FiX className="h-4 w-4 mr-1" />
              Limpiar filtros
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Rango de Fechas */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <FiCalendar className="inline h-4 w-4 mr-2 text-gray-500" />
              Rango de Fechas
            </label>
            <div className="flex space-x-2">
              <input
                type="date"
                value={dateFilter.dateFrom}
                onChange={(e) => setDateFilter({ ...dateFilter, dateFrom: e.target.value })}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CCFF26] focus:border-[#CCFF26]"
              />
              <input
                type="date"
                value={dateFilter.dateTo}
                onChange={(e) => setDateFilter({ ...dateFilter, dateTo: e.target.value })}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CCFF26] focus:border-[#CCFF26]"
              />
            </div>
          </div>

          {/* Presets de Fecha */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Accesos Rápidos
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => applyDatePreset('today')}
                className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors ${
                  activePreset === 'today' 
                    ? 'bg-[#CCFF26] text-gray-900 border-[#CCFF26]' 
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() => applyDatePreset('thisWeek')}
                className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors ${
                  activePreset === 'thisWeek' 
                    ? 'bg-[#CCFF26] text-gray-900 border-[#CCFF26]' 
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                Esta Semana
              </button>
              <button
                type="button"
                onClick={() => applyDatePreset('thisMonth')}
                className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors ${
                  activePreset === 'thisMonth' 
                    ? 'bg-[#CCFF26] text-gray-900 border-[#CCFF26]' 
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                Este Mes
              </button>
              <button
                type="button"
                onClick={() => applyDatePreset('last3Months')}
                className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors ${
                  activePreset === 'last3Months' 
                    ? 'bg-[#CCFF26] text-gray-900 border-[#CCFF26]' 
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                Últimos 3 Meses
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Flujo Visual */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Módulo 1: Cotizaciones */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 relative">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <FiFileText className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-3">
                <h3 className="text-lg font-semibold text-gray-900">
                  Cotizaciones
                  {hasActiveFilters && (
                    <span className="ml-2 text-xs text-green-600 font-normal">(filtrado)</span>
                  )}
                </h3>
              </div>
            </div>
            <FiArrowRight className="h-6 w-6 text-gray-400" />
          </div>
          
          <div className="space-y-3">
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.quotes.total}</p>
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-lg font-semibold text-blue-600">{formatCurrency(stats.quotes.totalValor)}</p>
            </div>
            
            <div className="pt-3 border-t border-gray-200 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Nuevas</span>
                <span className="font-medium text-yellow-600">{stats.quotes.nuevas}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">En Proceso</span>
                <span className="font-medium text-blue-600">{stats.quotes.enProceso}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Convertidas</span>
                <span className="font-medium text-green-600">{stats.quotes.convertidas}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Módulo 2: Pedidos */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 relative">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-[#CCFF26] bg-opacity-20 rounded-lg flex items-center justify-center">
                <FiPackage className="h-6 w-6 text-[#CCFF26]" />
              </div>
              <div className="ml-3">
                <h3 className="text-lg font-semibold text-gray-900">
                  Pedidos
                  {hasActiveFilters && (
                    <span className="ml-2 text-xs text-green-600 font-normal">(filtrado)</span>
                  )}
                </h3>
              </div>
            </div>
            <FiArrowRight className="h-6 w-6 text-gray-400" />
          </div>
          
          <div className="space-y-3">
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.orders.total}</p>
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-lg font-semibold text-[#CCFF26]">{formatCurrency(stats.orders.totalValor)}</p>
            </div>
            
            <div className="pt-3 border-t border-gray-200 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Pendientes por enviar</span>
                <span className="font-medium text-yellow-600">{stats.orders.pendientes}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">En Proceso</span>
                <span className="font-medium text-blue-600">{stats.orders.enProceso}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Facturados</span>
                <span className="font-medium text-green-600">{stats.orders.facturados}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Módulo 3: Recibos de Caja */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <FiDollarSign className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-3">
              <h3 className="text-lg font-semibold text-gray-900">
                Recibos de Caja
                {hasActiveFilters && (
                  <span className="ml-2 text-xs text-green-600 font-normal">(filtrado)</span>
                )}
              </h3>
            </div>
          </div>
          
          <div className="space-y-3">
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.receipts.total}</p>
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-lg font-semibold text-green-600">{formatCurrency(stats.receipts.totalMonto)}</p>
            </div>
            
            <div className="pt-3 border-t border-gray-200 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Nuevos</span>
                <span className="font-medium text-blue-600">{stats.receipts.nuevos}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Anulados</span>
                <span className="font-medium text-red-600">{stats.receipts.anulados}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPIs de Conversión */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Tasa de Conversión Cotizaciones → Pedidos */}
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg shadow-sm border border-blue-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <FiTrendingUp className="h-5 w-5 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-blue-900 mb-2">Tasa de Conversión</h3>
          <p className="text-3xl font-bold text-blue-600 mb-1">{calculateConversionRate()}%</p>
          <p className="text-xs text-blue-700">
            {stats.orders.total} pedidos de {stats.quotes.total} cotizaciones
          </p>
        </div>

        {/* Progreso de Pagos */}
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg shadow-sm border border-green-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
              <FiDollarSign className="h-5 w-5 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-green-900 mb-2">Pagos Recibidos</h3>
          <p className="text-3xl font-bold text-green-600 mb-1">{calculatePaymentProgress()}%</p>
          <p className="text-xs text-green-700">
            {formatCurrency(stats.receipts.totalMonto)} de {formatCurrency(stats.orders.totalValor)}
          </p>
        </div>

        {/* Valor Promedio por Pedido */}
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg shadow-sm border border-yellow-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-yellow-600 rounded-lg flex items-center justify-center">
              <FiPackage className="h-5 w-5 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-yellow-900 mb-2">Valor Promedio</h3>
          <p className="text-2xl font-bold text-yellow-600 mb-1">
            {formatCurrency(stats.orders.total > 0 ? stats.orders.totalValor / stats.orders.total : 0)}
          </p>
          <p className="text-xs text-yellow-700">Por pedido</p>
        </div>
      </div>

      {/* Alertas y Acciones Rápidas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alertas */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Alertas y Notificaciones</h3>
          <div className="space-y-3">
            {stats.quotes.nuevas > 0 && (
              <div className="flex items-center p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <FiClock className="h-5 w-5 text-yellow-600 mr-3" />
                <div>
                  <p className="text-sm font-medium text-yellow-900">
                    {stats.quotes.nuevas} cotizaciones nuevas
                  </p>
                  <p className="text-xs text-yellow-700">Pendientes de revisión</p>
                </div>
              </div>
            )}
            
            {stats.orders.pendientes > 0 && (
              <div className="flex items-center p-3 bg-orange-50 border border-orange-200 rounded-lg">
                <FiAlertCircle className="h-5 w-5 text-orange-600 mr-3" />
                <div>
                  <p className="text-sm font-medium text-orange-900">
                    {stats.orders.pendientes} pedidos pendientes por enviar
                  </p>
                  <p className="text-xs text-orange-700">Requieren atención</p>
                </div>
              </div>
            )}

            {stats.orders.facturados > 0 && (
              <div className="flex items-center p-3 bg-green-50 border border-green-200 rounded-lg">
                <FiCheckCircle className="h-5 w-5 text-green-600 mr-3" />
                <div>
                  <p className="text-sm font-medium text-green-900">
                    {stats.orders.facturados} pedidos facturados
                  </p>
                  <p className="text-xs text-green-700">{formatCurrency(stats.orders.facturadosValor)}</p>
                </div>
              </div>
            )}

            {stats.quotes.nuevas === 0 && stats.orders.pendientes === 0 && (
              <div className="flex items-center justify-center p-8 text-gray-400">
                <div className="text-center">
                  <FiCheckCircle className="h-12 w-12 mx-auto mb-2" />
                  <p className="text-sm">No hay alertas pendientes</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Acciones Rápidas */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h3>
          <div className="space-y-3">
            <a 
              href="/cotizaciones-tienda" 
              className="block p-4 border border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
            >
              <div className="flex items-center">
                <FiFileText className="h-5 w-5 text-blue-600 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Ver Cotizaciones</p>
                  <p className="text-xs text-gray-500">Gestionar cotizaciones pendientes</p>
                </div>
              </div>
            </a>

            <a 
              href="/pedidos-tienda" 
              className="block p-4 border border-gray-200 rounded-lg hover:border-[#CCFF26] hover:bg-[#CCFF26] hover:bg-opacity-10 transition-colors"
            >
              <div className="flex items-center">
                <FiPackage className="h-5 w-5 text-[#CCFF26] mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Ver Pedidos</p>
                  <p className="text-xs text-gray-500">Gestionar pedidos en curso</p>
                </div>
              </div>
            </a>

            <a 
              href="/recibos-caja-tienda" 
              className="block p-4 border border-gray-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors"
            >
              <div className="flex items-center">
                <FiDollarSign className="h-5 w-5 text-green-600 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Ver Recibos de Caja</p>
                  <p className="text-xs text-gray-500">Gestionar pagos recibidos</p>
                </div>
              </div>
            </a>
          </div>
        </div>
      </div>

      {/* Gráficos */}
      <div className="space-y-6">
        {/* Gráfico de Línea de Tiempo */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">
            Evolución del Flujo de Ventas (Valor Total)
            {hasActiveFilters && (
              <span className="ml-2 text-xs text-green-600 font-normal">(filtrado)</span>
            )}
          </h3>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={timelineData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="mes" />
              <YAxis 
                tickFormatter={(value) => {
                  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
                  if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
                  return `$${value}`;
                }}
              />
              <Tooltip 
                formatter={(value) => formatCurrency(value)}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="cotizacionesValor" 
                stroke="#3B82F6" 
                strokeWidth={3}
                name="Cotizaciones"
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line 
                type="monotone" 
                dataKey="pedidosValor" 
                stroke="#CCFF26" 
                strokeWidth={3}
                name="Pedidos"
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line 
                type="monotone" 
                dataKey="recibosValor" 
                stroke="#10B981" 
                strokeWidth={3}
                name="Recibos"
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Gráficos de Torta */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Distribución de Cotizaciones por Estado */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Cotizaciones por Estado
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={quotesDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="40%"
                  outerRadius={70}
                  label={({ value }) => value}
                >
                  {quotesDistribution.map((entry, index) => {
                    const colors = {
                      'Nueva': '#EAB308',
                      'En Proceso': '#3B82F6',
                      'Convertida a pedido': '#10B981',
                      'Anulada': '#EF4444'
                    };
                    return (
                      <Cell key={`cell-${index}`} fill={colors[entry.name] || '#94A3B8'} />
                    );
                  })}
                </Pie>
                <Tooltip />
                <Legend 
                  verticalAlign="bottom" 
                  height={60}
                  wrapperStyle={{ fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Distribución de Pedidos por Estado SAG */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Pedidos por Estado SAG
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={ordersDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="40%"
                  outerRadius={70}
                  label={({ value }) => value}
                >
                  {ordersDistribution.map((entry, index) => {
                    const colors = {
                      'Pendiente': '#F59E0B',
                      'TRAMITE': '#3B82F6',
                      'SIN_TRAMITAR': '#8B5CF6',
                      'FACTURADO_PARCIAL': '#06B6D4',
                      'FACTURADO_COMPLETO': '#10B981'
                    };
                    return (
                      <Cell key={`cell-${index}`} fill={colors[entry.name] || '#94A3B8'} />
                    );
                  })}
                </Pie>
                <Tooltip />
                <Legend 
                  verticalAlign="bottom" 
                  height={60}
                  wrapperStyle={{ fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Distribución por UEN */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Distribución por UEN
            </h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={uenDistribution}
                  dataKey="cotizaciones"
                  nameKey="nombre"
                  cx="50%"
                  cy="50%"
                  outerRadius={70}
                  label={({ value }) => value}
                >
                  {uenDistribution.map((entry, index) => {
                    const colors = {
                      'Luma': '#CCFF26',
                      'Lumen': '#3B82F6'
                    };
                    return (
                      <Cell key={`cell-${index}`} fill={colors[entry.nombre] || '#94A3B8'} />
                    );
                  })}
                </Pie>
                <Tooltip />
                <Legend 
                  verticalAlign="bottom" 
                  height={36}
                  wrapperStyle={{ fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-4 pt-4 border-t border-gray-200 space-y-2 text-sm">
              {uenDistribution.map((uen, index) => (
                <div key={index} className="flex justify-between text-gray-600">
                  <span className="font-medium">{uen.nombre}:</span>
                  <span className="text-xs">
                    {uen.cotizaciones} cot. | {uen.pedidos} ped. | {uen.recibos} rec.
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

