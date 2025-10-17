# PhoneDisplay Component

Componente reutilizable para mostrar números de teléfono con funcionalidad de llamada automática en dispositivos móviles.

## Características

- ✅ **Detección automática de dispositivos móviles** (iOS, Android, tablets)
- ✅ **Enlaces clicables solo en móviles** usando protocolo `tel:`
- ✅ **Limpieza automática de números** (elimina espacios, guiones, paréntesis)
- ✅ **Icono de teléfono** en dispositivos móviles
- ✅ **Formato visual consistente** en todos los dispositivos
- ✅ **Hover effects** apropiados
- ✅ **Tooltip informativo** con nombre del cliente

## Uso

```jsx
import PhoneDisplay from '../components/PhoneDisplay';

// Uso básico
<PhoneDisplay phoneNumber="312 836 8138" />

// Con nombre del cliente para tooltip
<PhoneDisplay 
  phoneNumber="312 836 8138" 
  customerName="María Clara Orozco" 
/>

// Con clases CSS personalizadas
<PhoneDisplay 
  phoneNumber="312 836 8138" 
  customerName="María Clara Orozco"
  className="text-lg font-semibold"
/>
```

## Props

| Prop | Tipo | Requerido | Descripción |
|------|------|-----------|-------------|
| `phoneNumber` | string | Sí | Número de teléfono a mostrar |
| `customerName` | string | No | Nombre del cliente para el tooltip |
| `className` | string | No | Clases CSS adicionales |

## Comportamiento

### En dispositivos móviles:
- Muestra el número como enlace clicable (azul, con subrayado en hover)
- Incluye icono de teléfono
- Al hacer clic, abre la aplicación de llamadas
- Muestra tooltip con nombre del cliente

### En escritorio:
- Muestra el número como texto normal
- Sin enlace ni icono
- Mantiene el formato visual consistente

## Detección de dispositivos

El componente detecta automáticamente:
- iOS (iPhone, iPad, iPod)
- Android
- Tablets
- Otros dispositivos móviles

## Limpieza de números

Los números se limpian automáticamente eliminando:
- Espacios
- Guiones (-)
- Paréntesis ()
- Puntos (.)

Ejemplo: `"312 836-8138"` → `"3128368138"` para el enlace `tel:`

## Implementación actual

- ✅ **Tabla de clientes**: Aplicado en la columna de teléfono
- 🔄 **Detalle del cliente**: Pendiente de implementar
- 🔄 **Formularios de contacto**: Pendiente de implementar
- 🔄 **Otras vistas**: Pendiente de implementar según necesidades
