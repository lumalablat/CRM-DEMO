import api from './api';

export const gestionPedidosAPI = {
  consultarGestionDemanda: async (parametros) => {
    console.log('[GESTION][API] POST /gestion-pedidos/datos', parametros);
    const { data } = await api.post('/gestion-pedidos/datos', parametros);
    console.log('[GESTION][API] /datos respuesta:', data);
    return data?.data || [];
  },
  consultarArticulos: async (categoria, linea, top) => {
    console.log('[GESTION][API] POST /gestion-pedidos/articulos', { categoria, linea, top });
    const { data } = await api.post('/gestion-pedidos/articulos', { categoria, linea, top });
    console.log('[GESTION][API] /articulos respuesta:', data);
    return data?.data || [];
  },
  generarDocumentos: async (documentos) => {
    console.log('[GESTION][API] POST /gestion-pedidos/generar-orden', { documentos });
    const { data } = await api.post('/gestion-pedidos/generar-orden', { documentos });
    console.log('[GESTION][API] /generar-orden respuesta:', data);
    return data || { success: true, documentosCreados: documentos?.length || 0 };
  },
};

export default gestionPedidosAPI;


