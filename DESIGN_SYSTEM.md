# 🎨 Sistema de Diseño CRM

## 📁 **Estructura de Archivos de Diseño**

### **Archivos Principales:**
- `client/src/index.css` - Estilos globales y componentes
- `client/src/components/Layout.jsx` - Estructura principal
- `client/src/components/Sidebar.jsx` - Menú lateral
- `client/src/components/Header.jsx` - Barra superior
- `client/src/pages/Clientes.jsx` - Ejemplo de implementación

---

## 🎯 **Paleta de Colores**

### **Colores Principales:**
```css
/* Verde principal */
--primary: #CCDD26
--primary-hover: #B8C722

/* Verde oscuro */
--dark: #00312D

/* Grises */
--gray-50: #f9fafb
--gray-100: #f3f4f6
--gray-200: #e5e7eb
--gray-300: #d1d5db
--gray-400: #9ca3af
--gray-500: #6b7280
--gray-600: #4b5563
--gray-700: #374151
--gray-800: #1f2937
--gray-900: #111827
```

---

## 🏗️ **Layout y Estructura**

### **Sidebar:**
- **Ancho fijo:** 256px (`w-64`)
- **Posición:** Fijo a la izquierda
- **Z-index:** 50
- **Sombra:** `shadow-lg`

### **Contenido Principal:**
- **Margen izquierdo:** 256px (`ml-64`)
- **Padding:** Responsivo (`p-4 sm:p-6 lg:p-8`)
- **Ancho máximo:** `max-w-7xl`
- **Centrado:** `mx-auto`

### **Responsive:**
```css
/* Móvil */
.p-4

/* Tablet */
.sm:p-6

/* Desktop */
.lg:p-8
```

---

## 🧩 **Componentes del Sistema**

### **1. Cards (Tarjetas)**
```css
.card {
  @apply bg-white rounded-xl shadow-sm border border-gray-200;
}

.card-header {
  @apply p-6 border-b border-gray-200;
}

.card-body {
  @apply p-6;
}

.card-footer {
  @apply p-6 border-t border-gray-200;
}
```

### **2. Botones**
```css
.btn-primary {
  @apply bg-[#CCDD26] hover:bg-[#B8C722] text-[#00312D] 
         px-6 py-3 rounded-xl font-semibold 
         transition-all duration-200 
         shadow-md hover:shadow-lg 
         transform hover:scale-105;
}

.btn-secondary {
  @apply bg-white hover:bg-gray-50 text-gray-700 
         px-4 py-2 rounded-lg 
         border border-gray-300 
         transition-colors;
}

.btn-danger {
  @apply bg-red-600 hover:bg-red-700 text-white 
         px-4 py-2 rounded-lg 
         transition-colors;
}
```

### **3. Formularios**
```css
.form-input {
  @apply w-full px-4 py-3 border border-gray-300 rounded-xl 
         focus:ring-2 focus:ring-[#CCDD26] focus:border-[#CCDD26] 
         transition-all duration-200;
}

.form-label {
  @apply block text-sm font-medium text-gray-700 mb-2;
}
```

### **4. Badges (Etiquetas)**
```css
.badge {
  @apply inline-flex px-3 py-1 text-xs font-semibold rounded-full;
}

.badge-success {
  @apply bg-green-100 text-green-800;
}

.badge-warning {
  @apply bg-yellow-100 text-yellow-800;
}

.badge-error {
  @apply bg-red-100 text-red-800;
}

.badge-info {
  @apply bg-blue-100 text-blue-800;
}
```

---

## ✨ **Animaciones y Transiciones**

### **Clases de Animación:**
```css
.fade-in {
  animation: fadeIn 0.5s ease-in-out;
}

.slide-in-right {
  animation: slideInRight 0.3s ease-out;
}

.slide-in-left {
  animation: slideInLeft 0.3s ease-out;
}

.scale-in {
  animation: scaleIn 0.2s ease-out;
}
```

### **Transiciones:**
```css
/* Todas las transiciones */
transition-all duration-200

/* Solo colores */
transition-colors

/* Solo transformaciones */
transition-transform duration-300 ease-in-out
```

---

## 📱 **Breakpoints Responsivos**

### **Tailwind CSS:**
```css
/* Móvil primero */
.p-4

/* Small (640px+) */
.sm:p-6

/* Medium (768px+) */
.md:p-6

/* Large (1024px+) */
.lg:p-8

/* Extra Large (1280px+) */
.xl:p-8
```

### **Media Queries Personalizadas:**
```css
/* Móvil */
@media (max-width: 768px) {
  .table-responsive th,
  .table-responsive td {
    @apply px-3 py-3;
  }
}

/* Desktop */
@media (min-width: 1024px) {
  .table-responsive th,
  .table-responsive td {
    @apply px-6 py-4;
  }
}
```

---

## 🎨 **Tipografía**

### **Títulos:**
```css
/* H1 Principal */
text-2xl lg:text-3xl font-bold text-[#00312D]

/* H2 Secundario */
text-xl font-semibold text-[#00312D]

/* H3 Sección */
text-lg font-medium text-gray-900
```

### **Texto:**
```css
/* Texto principal */
text-sm text-gray-900

/* Texto secundario */
text-sm text-gray-600

/* Texto pequeño */
text-xs text-gray-500
```

---

## 🔧 **Cómo Usar el Sistema**

### **1. Crear una nueva página:**
```jsx
import { useState } from 'react';
import Breadcrumb from '../components/Breadcrumb';

export default function MiPagina() {
  return (
    <div className="fade-in space-y-6">
      <Breadcrumb />
      
      {/* Header de página */}
      <div className="card">
        <div className="card-header">
          <h1 className="text-2xl lg:text-3xl font-bold text-[#00312D]">
            Título de la Página
          </h1>
        </div>
        <div className="card-body">
          {/* Contenido aquí */}
        </div>
      </div>
      
      {/* Más contenido */}
      <div className="card">
        <div className="card-body">
          <button className="btn-primary">
            Botón Principal
          </button>
        </div>
      </div>
    </div>
  );
}
```

### **2. Crear un formulario:**
```jsx
<div className="card">
  <div className="card-body space-y-4">
    <div>
      <label className="form-label">Nombre</label>
      <input 
        type="text" 
        className="form-input" 
        placeholder="Ingresa tu nombre"
      />
    </div>
    
    <div className="flex space-x-3">
      <button className="btn-primary">Guardar</button>
      <button className="btn-secondary">Cancelar</button>
    </div>
  </div>
</div>
```

### **3. Crear una tabla:**
```jsx
<div className="card overflow-hidden">
  <div className="overflow-x-auto">
    <table className="w-full">
      <thead className="bg-gray-50 border-b border-gray-200">
        <tr>
          <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
            Columna
          </th>
        </tr>
      </thead>
      <tbody className="bg-white divide-y divide-gray-200">
        <tr className="hover:bg-gray-50 transition-colors duration-200">
          <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
            <div className="text-sm text-gray-900">Datos</div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
```

---

## 🚀 **Mejores Prácticas**

### **1. Espaciado Consistente:**
- Usa `space-y-6` para separar secciones
- Usa `space-y-4` para elementos dentro de secciones
- Usa `space-x-3` para elementos horizontales

### **2. Colores:**
- Siempre usa las variables de color del sistema
- Mantén consistencia en hover states
- Usa colores semánticos para estados

### **3. Responsive:**
- Diseña móvil primero
- Usa breakpoints de Tailwind
- Prueba en diferentes tamaños de pantalla

### **4. Accesibilidad:**
- Usa contrastes adecuados
- Incluye estados hover y focus
- Mantén jerarquía visual clara

---

## 📚 **Recursos Adicionales**

### **Iconos:**
- **React Icons (Feather):** `react-icons/fi`
- **Tamaños estándar:** 16px, 18px, 20px, 24px

### **Gradientes:**
```css
/* Verde sutil */
bg-[#CCDD26]/10
bg-[#CCDD26]/20
```

### **Sombras:**
```css
/* Sombra sutil */
shadow-sm

/* Sombra media */
shadow-md

/* Sombra fuerte */
shadow-lg
```

---

## 🔍 **Debugging del Diseño**

### **Herramientas del Navegador:**
1. **DevTools** → Elements → Styles
2. **Responsive Design Mode**
3. **Console** para errores CSS

### **Clases de Debug:**
```css
/* Borde rojo para debug */
border-2 border-red-500

/* Fondo para debug */
bg-red-100
```

---

## 📝 **Notas de Implementación**

- **Tailwind CSS** es la base del sistema
- **CSS personalizado** para componentes específicos
- **Responsive first** approach
- **Consistencia** en espaciado y colores
- **Accesibilidad** integrada en el diseño

---

*Este sistema de diseño está diseñado para ser escalable, mantenible y fácil de usar para todo el equipo de desarrollo.*
