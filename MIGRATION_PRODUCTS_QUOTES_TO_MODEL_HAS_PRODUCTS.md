# Migración: products_quotes → model_has_products

## Estado Actual
- ✅ Tabla `model_has_products` existe en la BD
- ✅ Tabla `products_quotes` existe en la BD

## Mapeo de Campos

### Campos Directos
```
products_quotes.id                → model_has_products.id
products_quotes.parent_id         → NO SE USA (lógica cambia)
products_quotes.quote_id          → model_has_products.model_id
products_quotes.product_code      → model_has_products.codigo_producto
products_quotes.product_name      → model_has_products.descripcion_producto
products_quotes.notes             → model_has_products.observaciones
products_quotes.quantity          → model_has_products.cantidad
products_quotes.unit_price        → model_has_products.precio
products_quotes.descuento         → model_has_products.descuento
```

### Campos con Lógica de Negocio

#### product_id
- **Si es producto padre**: `ka_nl_articulo` de SAG
- **Si es componente hijo**: `ka_nl_articulo(padre) + ka_nl_articulo(hijo)` (concatenado sin separador)

#### espacio_id
- Guardar `spaces.id` del espacio seleccionado

#### componente
- **Solo para hijos**: `ka_nl_articulo` del padre
- **Para padres**: `NULL`

#### model_type
- Valor fijo: `'quotes'` o el tipo de modelo correspondiente

#### valor_descuento
- Calcular: `descuento * precio`

#### Campos desde SAG
- `codigo_producto`: `k_sc_codigo_articulo`
- `descripcion_producto`: `sc_detalle_articulo`
- `codigo_grupo`: `ka_ni_grupo`
- `grupo`: `sc_detalle_grupo` (desde tabla `grupos` donde `grupos.ka_ni_grupo = articulos.ka_ni_grupo`)

### Campos Adicionales en model_has_products
- `deleted_at`: NULL por defecto
- `es_instalable`: Campo adicional (a definir lógica)
- `codigo_subgrupo`: Campo adicional (a definir lógica)
- `detalle_subgrupo`: Campo adicional (a definir lógica)
- `order_id`: NULL (solo para pedidos)

## Archivos a Modificar

### Backend
1. ✅ `server/controllers/quotesStore.controller.js`
   - createQuote()
   - updateQuote()
   - getQuoteProducts()
   - Cualquier otra función que use products_quotes

2. ✅ `server/controllers/ordersStore.controller.js`
   - Funciones que referencien products_quotes

3. ✅ `server/run-migration.mjs`
   - Scripts de migración

### Base de Datos
1. ✅ Crear migración SQL
2. ⏳ Ejecutar migración (después de validación)
3. ⏳ Eliminar tabla products_quotes (después de validación)

## Notas Importantes

### Cambio de Estructura
- **Antes**: Relación padre-hijo con `parent_id`
- **Después**: Componentes identificados con `componente` field

### Validación Requerida
- ✅ Probar creación de cotizaciones
- ✅ Probar edición de cotizaciones
- ✅ Probar listado de productos
- ✅ Verificar versionamiento funciona
- ✅ Validar que no se pierdan datos

### Precauciones
- NO eliminar products_quotes hasta validación completa
- NO hacer commit hasta autorización
- Mantener backup de datos


