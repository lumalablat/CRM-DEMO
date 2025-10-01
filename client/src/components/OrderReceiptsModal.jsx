import { useState, useEffect } from 'react';
import { FiX, FiDollarSign, FiPlus, FiTrash2, FiCalendar } from 'react-icons/fi';
import { cashReceiptsStoreService } from '../services/cashReceiptsStoreService';
import { toast } from 'react-hot-toast';

const OrderReceiptsModal = ({ isOpen, onClose, orderId, orderTotal, orderConsecutivo }) => {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newReceipt, setNewReceipt] = useState({
    monto: '',
    observaciones: ''
  });

  useEffect(() => {
    if (isOpen && orderId) {
      loadReceipts();
    }
  }, [isOpen, orderId]);

  const loadReceipts = async () => {
    try {
      setLoading(true);
      // Filtrar recibos por order_id
      const response = await cashReceiptsStoreService.getReceipts({
        orderId: orderId
      });
      
      if (response.success && response.data) {
        setReceipts(response.data.receipts || []);
      }
    } catch (error) {
      console.error('Error cargando recibos:', error);
      toast.error('Error al cargar recibos de caja');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReceipt = async (e) => {
    e.preventDefault();
    
    if (!newReceipt.monto || parseFloat(newReceipt.monto) <= 0) {
      toast.error('El monto debe ser mayor a 0');
      return;
    }

    try {
      setLoading(true);
      const response = await cashReceiptsStoreService.createReceipt({
        order_id: orderId,
        total: parseFloat(newReceipt.monto),
        observaciones: newReceipt.observaciones
      });

      if (response.success) {
        toast.success('Recibo de caja creado exitosamente');
        setNewReceipt({ monto: '', observaciones: '' });
        setShowCreateForm(false);
        loadReceipts();
      }
    } catch (error) {
      console.error('Error creando recibo:', error);
      toast.error('Error al crear recibo de caja');
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalReceived = () => {
    return receipts.reduce((sum, receipt) => sum + (parseFloat(receipt.total) || 0), 0);
  };

  const calculatePending = () => {
    return orderTotal - calculateTotalReceived();
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('es-CO', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  const getEstadoBadge = (estadoId, estadoNombre) => {
    const colorsByEstadoId = {
      1: 'bg-blue-100 text-blue-800',    // Nuevo
      2: 'bg-red-100 text-red-800'        // Anulado
    };
    
    const color = colorsByEstadoId[estadoId] || 'bg-gray-100 text-gray-800';
    
    return (
      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${color}`}>
        {estadoNombre || 'Desconocido'}
      </span>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mr-3">
              <FiDollarSign className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Recibos de Caja - Pedido {orderConsecutivo || `#${orderId}`}
              </h2>
              <p className="text-sm text-gray-600">Valor total del pedido: {formatCurrency(orderTotal)}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <FiX className="h-6 w-6" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Resumen de Pagos */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-600 font-medium">Valor del Pedido</p>
              <p className="text-2xl font-bold text-blue-900">{formatCurrency(orderTotal)}</p>
            </div>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm text-green-600 font-medium">Total Recibido</p>
              <p className="text-2xl font-bold text-green-900">{formatCurrency(calculateTotalReceived())}</p>
            </div>
            <div className={`${calculatePending() > 0 ? 'bg-yellow-50 border-yellow-200' : 'bg-gray-50 border-gray-200'} border rounded-lg p-4`}>
              <p className={`text-sm font-medium ${calculatePending() > 0 ? 'text-yellow-600' : 'text-gray-600'}`}>
                Saldo Pendiente
              </p>
              <p className={`text-2xl font-bold ${calculatePending() > 0 ? 'text-yellow-900' : 'text-gray-900'}`}>
                {formatCurrency(calculatePending())}
              </p>
            </div>
          </div>

          {/* Botón Crear Nuevo Recibo */}
          {!showCreateForm && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="mb-4 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 flex items-center space-x-2"
            >
              <FiPlus className="h-4 w-4" />
              <span>Nuevo Recibo de Caja</span>
            </button>
          )}

          {/* Formulario de Creación */}
          {showCreateForm && (
            <div className="bg-gray-50 border border-gray-300 rounded-lg p-4 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Nuevo Recibo de Caja</h3>
              <form onSubmit={handleCreateReceipt}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Monto *
                    </label>
                    <input
                      type="number"
                      value={newReceipt.monto}
                      onChange={(e) => setNewReceipt({ ...newReceipt, monto: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      placeholder="0.00"
                      required
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Observaciones
                    </label>
                    <input
                      type="text"
                      value={newReceipt.observaciones}
                      onChange={(e) => setNewReceipt({ ...newReceipt, observaciones: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      placeholder="Observaciones opcionales"
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-3 mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateForm(false);
                      setNewReceipt({ monto: '', observaciones: '' });
                    }}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 flex items-center space-x-2"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b border-white"></div>
                        <span>Creando...</span>
                      </>
                    ) : (
                      <>
                        <FiPlus className="h-4 w-4" />
                        <span>Crear Recibo</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Lista de Recibos */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Recibos de Caja Registrados ({receipts.length})
            </h3>
            
            {loading && receipts.length === 0 ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
              </div>
            ) : receipts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FiDollarSign className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                <p>No hay recibos de caja registrados para este pedido</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        No. Recibo
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Fecha
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Monto
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Estado
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Observaciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {receipts.map((receipt) => (
                      <tr key={receipt.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                          {receipt.consecutivo || `#${receipt.id}`}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                          {formatDate(receipt.created_at)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-green-600">
                          {formatCurrency(receipt.total)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm">
                          {getEstadoBadge(receipt.estado, receipt.estado_nombre)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {receipt.detalles || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td colSpan="2" className="px-4 py-3 text-sm font-bold text-gray-900 text-right">
                        Total Recibido:
                      </td>
                      <td className="px-4 py-3 text-sm font-bold text-green-600">
                        {formatCurrency(calculateTotalReceived())}
                      </td>
                      <td colSpan="2"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end p-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderReceiptsModal;

