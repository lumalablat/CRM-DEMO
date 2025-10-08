import api from './api';

export const gestionPedidosAPI = {
  consultarGestionDemanda: async (parametros) => {
    const { data } = await api.post('/gestion-pedidos/datos', parametros);
    return data?.data || [];
  },
  consultarArticulos: async (categoria, linea, top) => {
    const { data } = await api.post('/gestion-pedidos/articulos', { categoria, linea, top });
    return data?.data || [];
  },
  generarDocumentos: async (documentos) => {
    const { data } = await api.post('/gestion-pedidos/generar-orden', { documentos });
    return data || { success: true, documentosCreados: documentos?.length || 0 };
  },
};

export default gestionPedidosAPI;


