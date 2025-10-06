# Sistema de Versionamiento de Cotizaciones

## Descripción General

Sistema completo de versionamiento implementado para las cotizaciones de la tienda. Cada vez que una cotización se edita, se crea una nueva versión manteniendo un historial completo de cambios.

## Cambios en Base de Datos

### Tabla `quotes`
- **`version`** (INT): Número de versión de la cotización (DEFAULT 1)
- **`origin_quote_id`** (INT NULL): ID de la cotización original (versión 1)

### Nueva Tabla `quote_versions`
Tabla de control de historial de versiones:
- `id`: INT PRIMARY KEY AUTO_INCREMENT
- `quote_id`: INT NOT NULL (ID de la cotización original)
- `quote_version_id`: INT NOT NULL (ID de la nueva versión)
- `version`: INT NOT NULL (Número de versión)
- `created_by`: INT (Usuario que creó esta versión)
- `created_at`: TIMESTAMP
- `notes`: TEXT (Notas sobre los cambios)

## Flujo de Versionamiento

### 1. Creación de Cotización Nueva
- Al crear una cotización por primera vez:
  - `version = 1`
  - `origin_quote_id = NULL`
- Este es el registro original/base de la cotización

### 2. Edición de Cotización Existente
Cuando un usuario edita y guarda una cotización:

a) **Se crea una NUEVA cotización** con:
   - Todos los campos actualizados con los nuevos valores
   - `origin_quote_id = [ID de la cotización versión 1]` (siempre apunta a la original)
   - `version = [versión_anterior + 1]`

b) **Se registra en `quote_versions`**:
   - `quote_id`: ID de la cotización original (versión 1)
   - `quote_version_id`: ID de la nueva cotización recién creada
   - `version`: Número de la nueva versión
   - `created_by`: ID del usuario que realizó la edición

### 3. Vista de Tabla de Cotizaciones
- **Solo se muestran las últimas versiones** de cada cotización
- Las versiones anteriores NO aparecen en el listado principal
- Query optimizado con subquery para filtrar por versión máxima

## Endpoints del Backend

### Existentes (Modificados)

#### `GET /api/quotes-store`
- **Modificado**: Ahora filtra automáticamente para mostrar solo la última versión
- Query optimizado con subquery
- Retorna campos adicionales: `version`, `origin_quote_id`

#### `POST /api/quotes-store`
- **Modificado**: Establece `version = 1` y `origin_quote_id = NULL` para nuevas cotizaciones

#### `PUT /api/quotes-store/:id`
- **Completamente reescrito**: En lugar de UPDATE, crea una NUEVA cotización
- Proceso:
  1. Obtiene versión actual y origin_quote_id
  2. Crea nueva cotización con version++
  3. Registra en quote_versions
  4. Copia productos a la nueva versión
- Retorna: ID de la nueva versión, versión número, origin_quote_id

### Nuevos Endpoints

#### `GET /api/quotes-store/:id/versions`
Obtiene el historial completo de versiones de una cotización

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "originQuoteId": 123,
    "currentQuoteId": 125,
    "currentVersion": 3,
    "totalVersions": 3,
    "versions": [
      {
        "id": 123,
        "version": 1,
        "created_at": "2025-01-01 10:00:00",
        "total": 1000000,
        "created_by_name": "Juan Pérez",
        "estado_nombre": "Nueva",
        "is_current": false
      },
      {
        "id": 124,
        "version": 2,
        "created_at": "2025-01-02 11:00:00",
        "total": 1100000,
        "modified_by": "María García",
        "estado_nombre": "Nueva",
        "is_current": false
      },
      {
        "id": 125,
        "version": 3,
        "created_at": "2025-01-03 12:00:00",
        "total": 1200000,
        "modified_by": "Pedro López",
        "estado_nombre": "Nueva",
        "is_current": true
      }
    ]
  }
}
```

#### `GET /api/quotes-store/:id/version/:versionId`
Obtiene los datos completos de una versión específica

## Frontend - Cambios Necesarios

### 1. Vista de Tabla (QuotesStorePage.jsx)
**YA FUNCIONA AUTOMÁTICAMENTE** - El backend filtra y muestra solo la última versión.

### 2. Vista de Detalle/Edición (EditQuoteForm.jsx)

#### Agregar Selector de Versiones
```jsx
// Estado para versiones
const [versions, setVersions] = useState([]);
const [selectedVersion, setSelectedVersion] = useState(null);
const [currentVersion, setCurrentVersion] = useState(1);

// Cargar historial de versiones
useEffect(() => {
  const fetchVersions = async () => {
    try {
      const response = await fetch(`/api/quotes-store/${quoteId}/versions`);
      const data = await response.json();
      if (data.success) {
        setVersions(data.data.versions);
        setCurrentVersion(data.data.currentVersion);
        setSelectedVersion(quoteId);
      }
    } catch (error) {
      console.error('Error cargando versiones:', error);
    }
  };
  
  if (quoteId) {
    fetchVersions();
  }
}, [quoteId]);

// Cambiar versión visualizada
const handleVersionChange = async (versionId) => {
  try {
    const response = await fetch(`/api/quotes-store/${quoteId}/version/${versionId}`);
    const data = await response.json();
    if (data.success) {
      // Cargar datos de esa versión en el formulario
      loadQuoteData(data.data);
      setSelectedVersion(versionId);
    }
  } catch (error) {
    console.error('Error cargando versión:', error);
  }
};
```

#### UI del Selector
```jsx
<div className="version-selector">
  <label>Versión:</label>
  <select 
    value={selectedVersion} 
    onChange={(e) => handleVersionChange(e.target.value)}
    disabled={!quoteId || versions.length === 0}
  >
    {versions.map(v => (
      <option key={v.id} value={v.id}>
        Versión {v.version} 
        {v.is_current && ' (Actual)'}
        - {new Date(v.created_at).toLocaleDateString()}
        - ${v.total.toLocaleString()}
      </option>
    ))}
  </select>
  
  {versions.length > 1 && (
    <button 
      type="button"
      onClick={() => setShowVersionHistory(true)}
      className="btn-history"
    >
      Ver Historial Completo
    </button>
  )}
</div>
```

#### Modal de Historial (Opcional)
```jsx
{showVersionHistory && (
  <div className="modal">
    <div className="modal-content">
      <h2>Historial de Versiones</h2>
      <table>
        <thead>
          <tr>
            <th>Versión</th>
            <th>Fecha</th>
            <th>Modificado por</th>
            <th>Total</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {versions.map(v => (
            <tr key={v.id} className={v.is_current ? 'current' : ''}>
              <td>V{v.version}</td>
              <td>{new Date(v.created_at).toLocaleString()}</td>
              <td>{v.modified_by || v.created_by_name}</td>
              <td>${v.total.toLocaleString()}</td>
              <td>{v.estado_nombre}</td>
              <td>
                <button onClick={() => handleVersionChange(v.id)}>
                  Ver
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button onClick={() => setShowVersionHistory(false)}>Cerrar</button>
    </div>
  </div>
)}
```

### 3. Manejo de Respuesta al Actualizar
```jsx
const handleUpdate = async (quoteData) => {
  try {
    const response = await fetch(`/api/quotes-store/${quoteId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(quoteData)
    });
    
    const data = await response.json();
    
    if (data.success) {
      // La respuesta incluye el ID de la NUEVA versión
      const newQuoteId = data.data.id;
      const newVersion = data.data.version;
      
      toast.success(`Cotización actualizada - Versión ${newVersion} creada`);
      
      // Redirigir a la NUEVA versión
      navigate(`/quotes-store/edit/${newQuoteId}`);
      
      // O recargar la página actual
      window.location.reload();
    }
  } catch (error) {
    console.error('Error:', error);
    toast.error('Error al actualizar cotización');
  }
};
```

## Ejemplo de Flujo Completo

```
Cotización Nueva → version = 1, id = 100 [VISIBLE en tabla]
    ↓ (usuario edita)
Nueva Cotización → version = 2, id = 101, origin_quote_id = 100 [VISIBLE en tabla]
    (versión 1 con id=100 ya NO aparece en la tabla principal)
    ↓ (usuario edita)
Nueva Cotización → version = 3, id = 102, origin_quote_id = 100 [VISIBLE en tabla]
    (versiones 1 y 2 ya NO aparecen en la tabla principal)
```

## Consideraciones Técnicas

1. **No se modifican cotizaciones existentes**: Solo se crean nuevas versiones
2. **quote_versions sirve como índice**: Para auditoría y trazabilidad
3. **Siempre mantener referencia a V1**: origin_quote_id siempre apunta a la versión original
4. **Query optimizado**: Subquery eficiente para filtrar últimas versiones
5. **Al editar**: Sistema identifica y carga automáticamente la última versión
6. **Transacciones**: Todo el proceso de versionamiento está en una transacción

## Migraciones Aplicadas

✅ Archivo: `database/add_quote_versioning.sql`
✅ Script: `add-quote-versioning.mjs`
✅ Ejecutado exitosamente

## Testing

### Probar Backend
```bash
# 1. Crear cotización nueva
POST /api/quotes-store
# Verificar: version = 1, origin_quote_id = NULL

# 2. Obtener cotización
GET /api/quotes-store/:id
# Verificar: version, origin_quote_id en respuesta

# 3. Actualizar cotización
PUT /api/quotes-store/:id
# Verificar: Respuesta con nuevo ID, version++

# 4. Listar cotizaciones
GET /api/quotes-store
# Verificar: Solo aparece última versión

# 5. Ver historial
GET /api/quotes-store/:id/versions
# Verificar: Todas las versiones listadas

# 6. Ver versión específica
GET /api/quotes-store/:id/version/:versionId
# Verificar: Datos de esa versión
```

## Estado de Implementación

✅ Base de datos (migración ejecutada)
✅ Backend - Crear con version=1
✅ Backend - Update con versionamiento
✅ Backend - Query filtrado por última versión
✅ Backend - Endpoint historial de versiones
✅ Backend - Endpoint ver versión específica
✅ Rutas configuradas
⏳ Frontend - Selector de versiones (pendiente)
⏳ Frontend - Modal historial (pendiente)
⏳ Frontend - Manejo de respuesta update (pendiente)

## Próximos Pasos

1. Implementar selector de versiones en el frontend
2. Agregar modal de historial completo
3. Actualizar manejo de respuesta al editar
4. Testing completo del flujo
5. Documentar para usuarios finales

