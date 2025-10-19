# 🔧 Configuración de Variables de Entorno

## ❓ ¿Por qué el archivo `.env` NO se sube a Git?

El archivo `.env` contiene información **SENSIBLE**:
- ✅ Contraseñas de bases de datos
- ✅ Claves secretas (JWT_SECRET)
- ✅ Credenciales de APIs
- ✅ URLs privadas

**Si subes esto a Git → Cualquiera podría acceder a tu base de datos** 😱

Por eso `.env` está en `.gitignore` y NO se sube al repositorio.

---

## 🚀 ¿Cómo funciona en Producción?

En producción, las variables de entorno se configuran **directamente en la plataforma** donde despliegas (Railway, Netlify, Vercel, etc.), NO desde el archivo `.env`.

---

## 📋 CONFIGURACIÓN EN RAILWAY (Backend)

### Paso 1: Accede a tu proyecto en Railway
1. Ve a [railway.app](https://railway.app/)
2. Selecciona tu proyecto
3. Haz clic en tu servicio (backend)

### Paso 2: Configura las Variables
1. Ve a la pestaña **"Variables"**
2. Haz clic en **"+ New Variable"**
3. Agrega cada variable:

```env
DB_HOST=luma_demo.cw70ec2iw43w.us-east-1.rds.amazonaws.com
DB_PORT=3306
DB_USER=admin
DB_PASSWORD=Luma2025*
DB_NAME=luma_demo

JWT_SECRET=tu_secreto_super_seguro_cambialo_en_produccion_12345
JWT_EXPIRES_IN=24h

FRONTEND_URL=https://tu-dominio-frontend.netlify.app
PORT=3000
NODE_ENV=production
```

### Paso 3: Deploy
Railway automáticamente hace redeploy cuando guardas las variables.

---

## 🌐 CONFIGURACIÓN EN NETLIFY (Frontend)

### Paso 1: Accede a tu sitio en Netlify
1. Ve a [netlify.com](https://netlify.com/)
2. Selecciona tu sitio
3. Ve a **Site settings → Environment variables**

### Paso 2: Configura las Variables
Haz clic en **"Add a variable"** y agrega:

```env
VITE_API_URL=https://tu-backend.railway.app
NODE_VERSION=20
```

### Paso 3: Redeploy
1. Ve a **Deploys**
2. Haz clic en **"Trigger deploy"** → **"Deploy site"**

---

## 🔄 FLUJO COMPLETO DE DEPLOYMENT

### 1. **Desarrollo Local** (Tu computadora)
```bash
# Usas el archivo .env local
server/.env  # ← NO se sube a Git
```

### 2. **Subes tu código a Git**
```bash
git add .
git commit -m "Nueva funcionalidad"
git push origin main
```

### 3. **Producción** (Railway/Netlify)
```
Railway/Netlify detectan el push
    ↓
Toman las variables de su dashboard
    ↓
Construyen y despliegan tu app
    ↓
Tu app usa las variables de producción
```

---

## 📝 ARCHIVO `.env.example`

Para que otros desarrolladores sepan qué variables necesitan, crea un archivo `.env.example` (SÍ se sube a Git):

**Ubicación**: `server/.env.example`

```env
# Database Configuration
DB_HOST=your-database-host
DB_PORT=3306
DB_USER=your-database-user
DB_PASSWORD=your-database-password
DB_NAME=your-database-name

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=24h

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Server Port
PORT=3000
```

Este archivo es una **plantilla** sin valores reales.

---

## 🔒 MEJORES PRÁCTICAS

### ✅ HACER:
- Usar diferentes valores en desarrollo y producción
- Cambiar el `JWT_SECRET` en producción por uno más seguro
- Usar bases de datos separadas para desarrollo y producción
- Documentar todas las variables necesarias en `.env.example`

### ❌ NO HACER:
- Nunca subir el archivo `.env` a Git
- Nunca hacer commit de contraseñas o keys
- Nunca compartir tu `.env` por Slack, email, etc.
- Nunca usar la misma base de datos para desarrollo y producción

---

## 🆘 SI PERDISTE TU `.env` LOCAL

Si hiciste `git reset --hard` y perdiste tu `.env`:

1. Copia el archivo `.env.example`:
```bash
cp server/.env.example server/.env
```

2. Edita `server/.env` con tus valores reales:
```bash
nano server/.env
# o usa tu editor favorito
```

3. Guarda y reinicia el servidor:
```bash
npm run dev
```

---

## 📚 RECURSOS

- [Documentación Railway - Variables de Entorno](https://docs.railway.app/develop/variables)
- [Documentación Netlify - Variables de Entorno](https://docs.netlify.com/environment-variables/overview/)
- [The Twelve-Factor App](https://12factor.net/config)



