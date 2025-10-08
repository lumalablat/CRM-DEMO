import { useState } from 'react';
import { FiRefreshCw, FiAlertTriangle, FiFileText } from 'react-icons/fi';
import { useGestionPedidos } from '../hooks/useGestionPedidos';

export default function GestionPedidos() {
  // Estados para filtros
  const [escalaTiempo, setEscalaTiempo] = useState('');
  const [periodoAnalisis, setPeriodoAnalisis] = useState('3meses');
  const [topResultados, setTopResultados] = useState('20');
  const [categoria, setCategoria] = useState('TODOS');
  const [linea, setLinea] = useState('TODOS');

  // Hook de gestión de pedidos (estado + lógica)
  const { loading, datos, error, actualizarTablero, actualizarAlertas, generarPreorden, actualizarCantidadCompra } = useGestionPedidos();

  // Handlers para filtros (no necesario para radio buttons)

  // Validar que todos los filtros estén completos
  const validateFilters = () => {
    if (!escalaTiempo) {
      alert('Por favor selecciona una Escala de Tiempo');
      return false;
    }
    if (!periodoAnalisis) {
      alert('Por favor selecciona un Período de Análisis');
      return false;
    }
    if (!topResultados) {
      alert('Por favor selecciona el Top de Resultados');
      return false;
    }
    if (!categoria || categoria === '') {
      alert('Por favor selecciona una Categoría');
      return false;
    }
    if (!linea || linea === '') {
      alert('Por favor selecciona una Línea');
      return false;
    }
    return true;
  };

  // Handlers para botones
  const handleActualizar = async () => {
    if (!validateFilters()) return;
    await actualizarTablero({
      escalaSeleccionada: escalaTiempo,
      periodoSeleccionado: periodoAnalisis,
      topSeleccionado: topResultados,
      categoria,
      linea,
    });
  };

  const handleAlertas = async () => {
    if (!validateFilters()) return;
    await actualizarAlertas({
      escalaSeleccionada: escalaTiempo,
      periodoSeleccionado: periodoAnalisis,
      topSeleccionado: topResultados,
      categoria,
      linea,
    });
  };

  const handleGenerarOrden = async () => {
    if (!validateFilters()) return;
    await generarPreorden();
  };

  return (
    <div className="w-full">
      {/* Header de la página - integrado con el header principal */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 -mx-6 -mt-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Gestión de Pedidos</h1>
            <p className="text-sm text-gray-600 mt-0.5">Análisis de inventario y generación de órdenes de compra/producción</p>
          </div>
        </div>
      </div>

      <div className="px-6">

      {/* Panel de Filtros */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Filtros de Búsqueda</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Escala de Tiempo - Radio buttons */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Escala de Tiempo <span className="text-red-500">*</span>
            </label>
            <div className="space-y-2">
              {[
                { value: 'diaria', label: 'Diaria' },
                { value: 'semanal', label: 'Semanal' },
                { value: 'quincenal', label: 'Quincenal' },
                { value: 'mensual', label: 'Mensual' }
              ].map(escala => (
                <label key={escala.value} className="flex items-center">
                  <input
                    type="radio"
                    name="escalaTiempo"
                    value={escala.value}
                    checked={escalaTiempo === escala.value}
                    onChange={(e) => setEscalaTiempo(e.target.value)}
                    className="h-4 w-4 text-lime-600 focus:ring-lime-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">{escala.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Período de Análisis - Radio buttons */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Período de Análisis <span className="text-red-500">*</span>
            </label>
            <div className="space-y-2">
              {[
                { value: '1mes', label: '1 Mes' },
                { value: '3meses', label: '3 Meses' },
                { value: '6meses', label: '6 Meses' },
                { value: '1anio', label: '1 Año' }
              ].map(periodo => (
                <label key={periodo.value} className="flex items-center">
                  <input
                    type="radio"
                    name="periodoAnalisis"
                    value={periodo.value}
                    checked={periodoAnalisis === periodo.value}
                    onChange={(e) => setPeriodoAnalisis(e.target.value)}
                    className="h-4 w-4 text-lime-600 focus:ring-lime-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">{periodo.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Top de Resultados - Radio buttons */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mostrar Top <span className="text-red-500">*</span>
            </label>
            <div className="space-y-2">
              {[
                { value: '10', label: '10' },
                { value: '20', label: '20' },
                { value: '30', label: '30' },
                { value: '40', label: '40' },
                { value: 'todos', label: 'Todos' }
              ].map(top => (
                <label key={top.value} className="flex items-center">
                  <input
                    type="radio"
                    name="topResultados"
                    value={top.value}
                    checked={topResultados === top.value}
                    onChange={(e) => setTopResultados(e.target.value)}
                    className="h-4 w-4 text-lime-600 focus:ring-lime-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">{top.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Categoría - Dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Categoría <span className="text-red-500">*</span>
            </label>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500"
            >
              <option value="TODOS">TODOS</option>
              <option value="DECORATIVO">DECORATIVO</option>
              <option value="COMERCIALIZADO">COMERCIALIZADO</option>
              <option value="SERVICIOS">SERVICIOS</option>
              <option value="ESPECIALES">ESPECIALES</option>
            </select>
          </div>

          {/* Línea - Dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Línea <span className="text-red-500">*</span>
            </label>
            <select
              value={linea}
              onChange={(e) => setLinea(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500"
            >
              <option value="TODOS">TODOS</option>
              <option value="COLGANTE">COLGANTE</option>
              <option value="DE MESA">DE MESA</option>
            </select>
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="flex flex-wrap gap-3 mt-6 pt-6 border-t border-gray-200">
          <button
            onClick={handleActualizar}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 bg-lime-600 hover:bg-lime-700 text-white font-medium rounded-lg shadow-sm transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FiRefreshCw className="mr-2 h-4 w-4" />
            Actualizar
          </button>

          <button
            onClick={handleAlertas}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white font-medium rounded-lg shadow-sm transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FiAlertTriangle className="mr-2 h-4 w-4" />
            Alertas
          </button>

          <button
            onClick={handleGenerarOrden}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-sm transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FiFileText className="mr-2 h-4 w-4" />
            Generar Orden de Compra/Producción
          </button>
        </div>
      </div>

      {/* Tabla de Resultados */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-900">Resultados del Análisis</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Código Componente
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Nombre Componente
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Categoría
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Línea
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Existencia Total Inventario
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Unidades Reservadas
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Unidades Disponibles
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  OC/OP en Camino para Stock
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Subtotal Inventario
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Rotación Promedio Último Mes
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Rotación Promedio Últimos 3 Meses
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Rotación Promedio Últimos 6 Meses
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Rotación Promedio Último Año
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Tiempo Mínimo de Inventario
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Cantidad Sugerida de Compra
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Empresa
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Unidades a Comprar o Producir
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan="17" className="px-6 py-12 text-center text-gray-500">
                    <div className="flex justify-center items-center">
                      <FiRefreshCw className="animate-spin h-6 w-6 mr-2" />
                      Cargando datos...
                    </div>
                  </td>
                </tr>
            ) : datos.length === 0 ? (
                <tr>
                  <td colSpan="17" className="px-6 py-12 text-center text-gray-500">
                    <div className="flex flex-col items-center">
                      <FiFileText className="h-12 w-12 text-gray-400 mb-3" />
                      <p className="text-lg font-medium">No hay datos para mostrar</p>
                      <p className="text-sm text-gray-400 mt-1">
                        Selecciona los filtros deseados y haz clic en "Actualizar" para cargar los datos
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                datos.map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {item.codigoComponente || item.codigo_componente}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.nombreComponente || item.nombre_componente}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.categoria}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.linea}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                      {item.existenciaTotalInventario || item.existencia_total}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                      {item.unidadesReservadas || item.unidades_reservadas}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                      {item.unidadesDisponibles || item.unidades_disponibles}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                      {item.ocOpEnCamino || item.oc_op_en_camino}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                      {item.subtotalInventario || item.subtotal_inventario}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                      {item.rotacion1Mes || item.rotacion_1mes}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                      {item.rotacion3Meses || item.rotacion_3meses}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                      {item.rotacion6Meses || item.rotacion_6meses}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                      {item.rotacion12Meses || item.rotacion_1anio}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                      {item.tiempoMinimo || item.tiempo_minimo_inventario}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                      {item.cantidadSugerida || item.cantidad_sugerida_compra}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.empresa}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right">
                      <input
                        type="number"
                        value={item.unidadesAComprar || item.unidades_comprar_producir || 0}
                        className="w-20 px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-lime-500 text-right"
                        min="0"
                        onChange={(e) => actualizarCantidadCompra(item.codigoComponente || item.codigo_componente, parseInt(e.target.value) || 0)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer con información adicional */}
        {datos.length > 0 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex justify-between items-center text-sm text-gray-600">
              <span>Total de registros: {datos.length}</span>
              <span>Última actualización: {new Date().toLocaleString('es-CO')}</span>
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

