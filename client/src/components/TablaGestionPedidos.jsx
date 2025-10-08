import { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
} from '@tanstack/react-table';
import { FiChevronUp, FiChevronDown, FiFilter } from 'react-icons/fi';

export default function TablaGestionPedidos({ datos, loading }) {
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);

  // Definir las columnas
  const columns = useMemo(
    () => [
      {
        accessorKey: 'codigoComponente',
        header: 'Código',
        size: 100,
        cell: ({ getValue }) => (
          <div className="font-medium text-gray-900 whitespace-nowrap">
            {getValue()}
          </div>
        ),
      },
      {
        accessorKey: 'nombreComponente',
        header: 'Nombre Componente',
        size: 200,
        cell: ({ getValue }) => (
          <div className="text-gray-900 break-words">
            {getValue()}
          </div>
        ),
      },
      {
        accessorKey: 'categoria',
        header: 'Categoría',
        size: 120,
        cell: ({ getValue }) => (
          <div className="text-gray-900 whitespace-nowrap">
            {getValue()}
          </div>
        ),
      },
      {
        accessorKey: 'linea',
        header: 'Línea',
        size: 120,
        cell: ({ getValue }) => (
          <div className="text-gray-900 whitespace-nowrap">
            {getValue()}
          </div>
        ),
      },
      {
        accessorKey: 'existenciaTotalInventario',
        header: 'Existencia Total',
        size: 100,
        cell: ({ getValue }) => (
          <div className="text-right text-gray-900 whitespace-nowrap">
            {getValue()?.toLocaleString() || 0}
          </div>
        ),
      },
      {
        accessorKey: 'unidadesReservadas',
        header: 'Unid. Reservadas',
        size: 100,
        cell: ({ getValue }) => (
          <div className="text-right text-gray-900 whitespace-nowrap">
            {getValue()?.toLocaleString() || 0}
          </div>
        ),
      },
      {
        accessorKey: 'unidadesDisponibles',
        header: 'Unid. Disponibles',
        size: 100,
        cell: ({ getValue }) => (
          <div className="text-right text-gray-900 whitespace-nowrap">
            {getValue()?.toLocaleString() || 0}
          </div>
        ),
      },
      {
        accessorKey: 'ocOpEnCamino',
        header: 'OC/OP en Camino',
        size: 100,
        cell: ({ getValue }) => (
          <div className="text-right text-gray-900 whitespace-nowrap">
            {getValue()?.toLocaleString() || 0}
          </div>
        ),
      },
      {
        accessorKey: 'subtotalInventario',
        header: 'Subtotal Inventario',
        size: 120,
        cell: ({ getValue }) => (
          <div className="text-right text-gray-900 whitespace-nowrap">
            {getValue()?.toLocaleString() || 0}
          </div>
        ),
      },
      {
        accessorKey: 'rotacionPromedioUltimoMes',
        header: 'Rot. 1 Mes',
        size: 90,
        cell: ({ getValue }) => (
          <div className="text-right text-gray-900 whitespace-nowrap">
            {getValue()?.toFixed(2) || '0.00'}
          </div>
        ),
      },
      {
        accessorKey: 'rotacionPromedioUltimos3Meses',
        header: 'Rot. 3 Meses',
        size: 90,
        cell: ({ getValue }) => (
          <div className="text-right text-gray-900 whitespace-nowrap">
            {getValue()?.toFixed(2) || '0.00'}
          </div>
        ),
      },
      {
        accessorKey: 'rotacionPromedioUltimos6Meses',
        header: 'Rot. 6 Meses',
        size: 90,
        cell: ({ getValue }) => (
          <div className="text-right text-gray-900 whitespace-nowrap">
            {getValue()?.toFixed(2) || '0.00'}
          </div>
        ),
      },
      {
        accessorKey: 'rotacionPromedioUltimoAnio',
        header: 'Rot. 1 Año',
        size: 90,
        cell: ({ getValue }) => (
          <div className="text-right text-gray-900 whitespace-nowrap">
            {getValue()?.toFixed(2) || '0.00'}
          </div>
        ),
      },
      {
        accessorKey: 'tiempoMinimoInventario',
        header: 'Tiempo Mín. Inv.',
        size: 100,
        cell: ({ getValue }) => (
          <div className="text-right text-gray-900 whitespace-nowrap">
            {getValue() || 0}
          </div>
        ),
      },
      {
        accessorKey: 'cantidadSugeridaCompra',
        header: 'Cant. Sugerida',
        size: 100,
        cell: ({ getValue }) => (
          <div className="text-right text-gray-900 whitespace-nowrap">
            {getValue()?.toLocaleString() || 0}
          </div>
        ),
      },
      {
        accessorKey: 'empresa',
        header: 'Empresa',
        size: 120,
        cell: ({ getValue }) => (
          <div className="text-gray-900 break-words">
            {getValue() || '-'}
          </div>
        ),
      },
      {
        accessorKey: 'unidadesAComprar',
        header: 'Unid. a Comprar',
        size: 100,
        cell: ({ getValue, row, table }) => (
          <input
            type="number"
            min="0"
            value={getValue() || 0}
            onChange={(e) => {
              const newValue = parseInt(e.target.value) || 0;
              // Aquí puedes agregar lógica para actualizar el estado
              console.log('Actualizar unidades a comprar:', row.original.codigoComponente, newValue);
            }}
            className="w-full px-2 py-1 text-right border border-gray-300 rounded focus:ring-2 focus:ring-lime-500 focus:border-lime-500"
          />
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: datos,
    columns,
    state: {
      sorting,
      columnFilters,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-lime-600"></div>
        <span className="ml-3 text-gray-600">Cargando datos...</span>
      </div>
    );
  }

  if (datos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-lg font-medium text-gray-600">No hay datos para mostrar</p>
        <p className="text-sm text-gray-400 mt-1">
          Selecciona los filtros deseados y haz clic en "Actualizar" para cargar los datos
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-auto max-h-[calc(100vh-400px)]">
      <table className="min-w-full divide-y divide-gray-200 border-collapse">
        <thead className="bg-gray-50">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header, index) => (
                <th
                  key={header.id}
                  style={{ width: header.getSize() }}
                  className={`px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b-2 border-gray-200 ${
                    index === 0 
                      ? 'sticky top-0 left-0 z-30 bg-gray-50 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]' 
                      : 'sticky top-0 z-10 bg-gray-50'
                  }`}
                >
                  <div className="space-y-2">
                    {/* Header con ordenamiento */}
                    <div
                      className={`flex items-center gap-2 ${
                        header.column.getCanSort() ? 'cursor-pointer select-none' : ''
                      }`}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <span className="flex-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </span>
                      {header.column.getCanSort() && (
                        <span className="flex-shrink-0">
                          {{
                            asc: <FiChevronUp className="h-4 w-4 text-lime-600" />,
                            desc: <FiChevronDown className="h-4 w-4 text-lime-600" />,
                          }[header.column.getIsSorted()] || (
                            <span className="text-gray-400 text-xs">⇅</span>
                          )}
                        </span>
                      )}
                    </div>
                    
                    {/* Input de filtro */}
                    <input
                      type="text"
                      value={(header.column.getFilterValue() ?? '')}
                      onChange={(e) => header.column.setFilterValue(e.target.value)}
                      placeholder="Filtrar..."
                      className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-lime-500 focus:border-lime-500"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="group hover:bg-gray-50 transition-colors">
              {row.getVisibleCells().map((cell, index) => (
                <td
                  key={cell.id}
                  className={`px-3 py-2 text-sm border-b border-gray-100 ${
                    index === 0 ? 'sticky left-0 z-10 bg-white group-hover:bg-gray-50 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]' : ''
                  }`}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      
      {/* Info de filas */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 text-sm text-gray-600">
        Mostrando {table.getFilteredRowModel().rows.length} de {datos.length} registros
      </div>
    </div>
  );
}

