# 🚀 CRM Sistema - Sistema de Gestión de Relaciones con Clientes

[![Node.js](https://img.shields.io/badge/Node.js-20.17.0-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18.2.0-blue.svg)](https://reactjs.org/)
[![Express](https://img.shields.io/badge/Express-4.18.2-black.svg)](https://expressjs.com/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-orange.svg)](https://www.mysql.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.3.0-38B2AC.svg)](https://tailwindcss.com/)

## 📋 **Descripción**

**CRM Sistema** es una aplicación web completa para la gestión de relaciones con clientes, desarrollada con tecnologías modernas y un diseño responsive. El sistema permite administrar clientes, usuarios, productos, proyectos y más, con una interfaz intuitiva y funcionalidades avanzadas.

## ✨ **Características Principales**

### 🔐 **Autenticación y Seguridad**
- Sistema de login seguro con JWT
- Recuperación de contraseñas por email
- Gestión de roles y permisos
- Middleware de autenticación

### 👥 **Gestión de Clientes**
- CRUD completo de clientes
- Búsqueda y filtros avanzados
- Paginación inteligente
- Historial de cambios

### 🏗️ **Gestión de Proyectos**
- Creación y seguimiento de proyectos
- Especificaciones técnicas
- Cotizaciones y pedidos
- Recibos de caja

### 🏪 **Gestión de Tiendas**
- Productos y servicios
- Cotizaciones comerciales
- Pedidos y facturación
- Control de inventario

### 📊 **Dashboard y Reportes**
- Estadísticas en tiempo real
- Métricas de rendimiento
- Exportación de datos
- Gráficos interactivos

## 🛠️ **Tecnologías Utilizadas**

### **Frontend**
- **React 18** - Biblioteca de interfaz de usuario
- **Vite** - Herramienta de construcción rápida
- **Tailwind CSS** - Framework CSS utility-first
- **React Router** - Enrutamiento de aplicaciones
- **React Icons** - Iconografía moderna
- **Axios** - Cliente HTTP

### **Backend**
- **Node.js** - Runtime de JavaScript
- **Express.js** - Framework web
- **MySQL2** - Cliente de base de datos
- **JWT** - Autenticación stateless
- **Bcryptjs** - Hashing de contraseñas
- **Nodemailer** - Envío de emails
- **CORS** - Cross-origin resource sharing

### **Base de Datos**
- **MySQL 8.0** - Sistema de gestión de bases de datos
- **AWS RDS** - Base de datos en la nube
- **Migrations** - Control de versiones de esquema

## 🚀 **Instalación y Configuración**

### **Prerrequisitos**
- Node.js 20.17.0 o superior
- MySQL 8.0 o superior
- Git

### **1. Clonar el repositorio**
```bash
git clone https://github.com/tu-usuario/crm-sistema.git
cd crm-sistema
```

### **2. Instalar dependencias**
```bash
# Instalar dependencias del proyecto principal
npm install

# Instalar dependencias del servidor
cd server
npm install

# Instalar dependencias del cliente
cd ../client
npm install
```

### **3. Configurar variables de entorno**
```bash
# En el directorio server/
cp .env.example .env

# Editar .env con tus configuraciones
nano .env
```

**Variables de entorno requeridas:**
```env
# Base de datos
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password
DB_NAME=crm_sistema

# JWT
JWT_SECRET=tu_secreto_jwt
JWT_EXPIRES_IN=24h

# Email (opcional)
EMAIL_USER=tu_email@gmail.com
EMAIL_PASSWORD=tu_app_password
FRONTEND_URL=http://localhost:5173

# Servidor
PORT=3001
```

### **4. Configurar la base de datos**
```bash
# Conectar a MySQL
mysql -u root -p

# Crear la base de datos
CREATE DATABASE IF NOT EXISTS crm_sistema;

# Ejecutar el esquema
USE crm_sistema;
SOURCE database/schema.sql;
```

### **5. Ejecutar la aplicación**
```bash
# Desde el directorio raíz
npm run dev

# O ejecutar por separado:
# Terminal 1 - Servidor
cd server && npm run dev

# Terminal 2 - Cliente
cd client && npm run dev
```

## 🌐 **Acceso a la Aplicación**

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3001
- **Credenciales por defecto:**
  - **Email:** admin@crm.com
  - **Contraseña:** admin123

## 📱 **Características Responsivas**

- **Mobile First** - Diseño optimizado para móviles
- **Breakpoints** - Adaptable a todos los dispositivos
- **Touch Friendly** - Interfaz táctil optimizada
- **Progressive Web App** - Funcionalidad offline

## 🎨 **Sistema de Diseño**

El proyecto incluye un sistema de diseño completo con:
- **Paleta de colores** consistente
- **Componentes reutilizables**
- **Tipografía** jerárquica
- **Espaciado** sistemático
- **Animaciones** suaves

Ver [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) para más detalles.

## 🔧 **Estructura del Proyecto**

```
crm-sistema/
├── client/                 # Frontend React
│   ├── src/
│   │   ├── components/    # Componentes reutilizables
│   │   ├── pages/         # Páginas de la aplicación
│   │   ├── services/      # Servicios API
│   │   ├── context/       # Contexto de React
│   │   └── utils/         # Utilidades
│   ├── public/            # Archivos estáticos
│   └── package.json
├── server/                # Backend Node.js
│   ├── controllers/       # Controladores de la API
│   ├── routes/           # Rutas de la API
│   ├── middleware/       # Middleware personalizado
│   ├── services/         # Servicios del backend
│   ├── config/           # Configuraciones
│   └── package.json
├── database/              # Esquemas y migraciones
├── docs/                  # Documentación
└── package.json           # Scripts del proyecto
```

## 📚 **API Endpoints**

### **Autenticación**
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/forgot-password` - Recuperar contraseña
- `POST /api/auth/reset-password` - Restablecer contraseña
- `POST /api/auth/change-password` - Cambiar contraseña
- `GET /api/auth/verify` - Verificar token

### **Clientes**
- `GET /api/clients` - Listar clientes
- `POST /api/clients` - Crear cliente
- `PUT /api/clients/:id` - Actualizar cliente
- `DELETE /api/clients/:id` - Eliminar cliente

### **Usuarios**
- `GET /api/users` - Listar usuarios
- `POST /api/users` - Crear usuario
- `PUT /api/users/:id` - Actualizar usuario
- `DELETE /api/users/:id` - Eliminar usuario

## 🧪 **Testing**

```bash
# Ejecutar tests del servidor
cd server && npm test

# Ejecutar tests del cliente
cd client && npm test

# Ejecutar tests de integración
npm run test:integration
```

## 🚀 **Despliegue**

### **Despliegue en Producción**
```bash
# Construir el cliente
cd client && npm run build

# Configurar variables de producción
# Configurar base de datos de producción
# Configurar dominio y SSL

# Iniciar servidor de producción
cd server && npm start
```

### **Docker (Opcional)**
```bash
# Construir imagen
docker build -t crm-sistema .

# Ejecutar contenedor
docker run -p 3001:3001 crm-sistema
```

## 🔄 **Workflow de Desarrollo**

Este proyecto utiliza **GitFlow** con dos ramas principales:

- **`main`** - Código de producción estable
- **`develop`** - Integración y testing de nuevas funcionalidades

### **📖 Flujo de Trabajo Completo**
Ver [WORKFLOW.md](./WORKFLOW.md) para instrucciones detalladas del flujo de desarrollo.

### **🚀 Inicio Rápido para Desarrolladores**
```bash
# 1. Clonar y configurar
git clone https://github.com/lumalablat/fokuss-app.git
cd fokuss-app

# 2. Cambiar a rama de desarrollo
git checkout develop
git pull origin develop

# 3. Crear rama para nueva funcionalidad
git checkout -b feature/mi-funcionalidad

# 4. Desarrollar, commit y push
git add .
git commit -m "feat: nueva funcionalidad"
git push -u origin feature/mi-funcionalidad

# 5. Crear Pull Request: feature/mi-funcionalidad → develop
```

## 🤝 **Contribución**

1. **Fork** el proyecto
2. **Crea** una rama feature desde `develop` (`git checkout -b feature/AmazingFeature`)
3. **Commit** tus cambios (`git commit -m 'feat: Add some AmazingFeature'`)
4. **Push** a la rama (`git push origin feature/AmazingFeature`)
5. **Abre** un Pull Request hacia `develop`
6. **Después del review**, se integrará a `develop` y luego a `main`

## 📄 **Licencia**

Este proyecto está bajo la Licencia MIT. Ver el archivo [LICENSE](LICENSE) para más detalles.

## 👥 **Autores**

- **Tu Nombre** - *Desarrollo inicial* - [TuUsuario](https://github.com/TuUsuario)

## 🙏 **Agradecimientos**

- **Tailwind CSS** por el increíble framework de CSS
- **React Team** por la biblioteca de interfaz de usuario
- **Express.js** por el framework web minimalista
- **MySQL** por el sistema de gestión de bases de datos

## 📞 **Soporte**

Si tienes alguna pregunta o necesitas ayuda:
- **Issues:** [GitHub Issues](https://github.com/tu-usuario/crm-sistema/issues)
- **Email:** tu-email@ejemplo.com
- **Documentación:** [Wiki del proyecto](https://github.com/tu-usuario/crm-sistema/wiki)

---

⭐ **Si te gusta este proyecto, ¡dale una estrella en GitHub!**
