import { useState } from 'react';
import { gestionPedidosAPI } from '../services/gestionPedidosService';

export const useGestionPedidos = () => {
  const [loading, setLoading] = useState(false);
  const [datos, setDatos] = useState([]);
  const [error, setError] = useState(null);

  const validarFiltros = (filtros) => {
    if (!filtros?.escalaSeleccionada) throw new Error('Debes seleccionar una Escala de Tiempo');
    if (!filtros?.periodoSeleccionado) throw new Error('Debes seleccionar un Período de Análisis');
    if (!filtros?.topSeleccionado && filtros?.topSeleccionado !== 0) throw new Error('Debes seleccionar un Top');
    if (!filtros?.categoria || !filtros?.linea) throw new Error('Debes seleccionar Categoría y Línea');
    return true;
  };

  const actualizarTablero = async (filtros) => {
    try {
      console.log('[GESTION][Actualizar] Click en Actualizar con filtros:', filtros);
      setLoading(true);
      setError(null);
      validarFiltros(filtros);
      const parametros = {
        tiempoRotacion: filtros.escalaSeleccionada,
        categoria: filtros.categoria,
        linea: filtros.linea,
        top: filtros.topSeleccionado,
        tiempoSugerido: filtros.periodoSeleccionado,
        articuloSeleccionado: '',
        alertas: 0,
      };
      console.log('[GESTION][Actualizar] Enviando a API /gestion-pedidos/datos:', parametros);
      const resultados = await gestionPedidosAPI.consultarGestionDemanda(parametros);
      console.log('[GESTION][Actualizar] Resultados recibidos. rows:', Array.isArray(resultados) ? resultados.length : 'N/A');
      setDatos(resultados || []);
      return { success: true, message: 'Tablero actualizado correctamente' };
    } catch (err) {
      console.error('[GESTION][Actualizar] Error:', err?.message || err);
      setError(err.message || 'Error actualizando tablero');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const actualizarAlertas = async (filtros) => {
    try {
      console.log('[GESTION][Alertas] Click en Alertas con filtros:', filtros);
      setLoading(true);
      setError(null);
      validarFiltros(filtros);
      const parametros = {
        tiempoRotacion: filtros.escalaSeleccionada,
        categoria: filtros.categoria,
        linea: filtros.linea,
        top: filtros.topSeleccionado,
        tiempoSugerido: filtros.periodoSeleccionado,
        articuloSeleccionado: '',
        alertas: 1,
      };
      console.log('[GESTION][Alertas] Enviando a API /gestion-pedidos/datos:', parametros);
      const resultados = await gestionPedidosAPI.consultarGestionDemanda(parametros);
      console.log('[GESTION][Alertas] Resultados recibidos. rows:', Array.isArray(resultados) ? resultados.length : 'N/A');
      setDatos(resultados || []);
      return { success: true, message: 'Tablero actualizado con alertas' };
    } catch (err) {
      console.error('[GESTION][Alertas] Error:', err?.message || err);
      setError(err.message || 'Error actualizando alertas');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const generarPreorden = async () => {
    try {
      console.log('[GESTION][GenerarOrden] Click en Generar Orden');
      setLoading(true);
      setError(null);
      const documentos = (datos || [])
        .filter((row) => Number(row.unidadesAComprar) > 0)
        .map((row) => ({
          articulo: row.codigoComponente,
          cantidad: Number(row.unidadesAComprar) || 0,
          categoria: row.categoria,
          empresa: row.empresa,
          valor: Number(row.costo) || 0,
          bodega: row.bodega,
        }));
      console.log('[GESTION][GenerarOrden] Documentos a generar:', documentos.length, documentos);
      if (documentos.length === 0) throw new Error('No hay artículos con cantidad a comprar');
      const resultado = await gestionPedidosAPI.generarDocumentos(documentos);
      console.log('[GESTION][GenerarOrden] Respuesta API:', resultado);
      setDatos((prev) => prev.map((row) => ({ ...row, unidadesAComprar: 0 })));
      return { success: true, message: `Se generaron ${resultado.documentosCreados || 0} documentos correctamente` };
    } catch (err) {
      console.error('[GESTION][GenerarOrden] Error:', err?.message || err);
      setError(err.message || 'Error generando documentos');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const actualizarCantidadCompra = (codigoComponente, nuevaCantidad) => {
    console.log('[GESTION][Cantidad] Ajuste unidades a comprar:', { codigoComponente, nuevaCantidad });
    setDatos((prev) =>
      (prev || []).map((row) =>
        row.codigoComponente === codigoComponente
          ? { ...row, unidadesAComprar: Number(nuevaCantidad) || 0 }
          : row,
      ),
    );
  };

  return { loading, datos, error, actualizarTablero, actualizarAlertas, generarPreorden, actualizarCantidadCompra };
};


