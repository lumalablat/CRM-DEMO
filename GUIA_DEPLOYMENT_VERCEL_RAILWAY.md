# 🚀 Guía de Deployment: Vercel + Railway

## 📋 Resumen de la Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                    TU APLICACIÓN                             │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  🌐 FRONTEND (React + Vite)                                 │
│     → Desplegado en VERCEL                                  │
│     → https://tu-app.vercel.app                             │
│                                                              │
│  🚂 BACKEND (Node.js + Express)                             │
│     → Desplegado en RAILWAY                                 │
│     → https://tu-backend.railway.app                        │
│                                                              │
│  💾 BASE DE DATOS (MySQL)                                   │
│     → AWS RDS (ya configurada ✅)                           │
│     → luma_demo.cw70ec2iw43w.us-east-1.rds.amazonaws.com      │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎯 PASO 1: Deploy del Backend en Railway

### 1.1 Crear cuenta en Railway

1. Ve a [railway.app](https://railway.app/)
2. Haz clic en **"Start a New Project"**
3. Selecciona **"Deploy from GitHub repo"**
4. Autoriza Railway para acceder a tu repositorio
5. Selecciona el repositorio: `crm-sistema`

### 1.2 Configurar el servicio

1. Railway detectará automáticamente que es un proyecto Node.js
2. En **Settings**:
   - **Root Directory**: `server`
   - **Start Command**: `npm run start:production`
   - **Healthcheck Path**: `/api/health`

### 1.3 Configurar Variables de Entorno

Ve a la pestaña **"Variables"** y agrega:

```env
DB_HOST=luma_demo.cw70ec2iw43w.us-east-1.rds.amazonaws.com
DB_PORT=3306
DB_USER=admin
DB_PASSWORD=Luma2025*
DB_NAME=luma_demo

JWT_SECRET=tu_secreto_super_seguro_cambialo_en_produccion_12345
JWT_EXPIRES_IN=24h

NODE_ENV=production
PORT=3000

# Esta la agregarás después de desplegar el frontend
FRONTEND_URL=https://tu-app.vercel.app
```

### 1.4 Deploy

1. Railway automáticamente hará el deploy
2. Espera unos 2-3 minutos
3. Verás tu URL del backend: `https://crm-sistema-production.up.railway.app`
4. **Copia esta URL** - la necesitarás para el frontend

### 1.5 Verificar que funciona

Abre en tu navegador:
```
https://tu-backend.railway.app/api/health
```

Deberías ver:
```json
{"ok": true}
```

---

## 🌐 PASO 2: Deploy del Frontend en Vercel

### 2.1 Crear cuenta en Vercel

1. Ve a [vercel.com](https://vercel.com/)
2. Haz clic en **"Start Deploying"**
3. Conecta con GitHub
4. Selecciona **"Import Git Repository"**
5. Selecciona tu repositorio: `crm-sistema`

### 2.2 Configurar el proyecto

En la pantalla de configuración:

- **Framework Preset**: Vite
- **Root Directory**: `client`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`

### 2.3 Configurar Variables de Entorno

En **Environment Variables**, agrega:

```env
VITE_API_URL=https://tu-backend.railway.app
NODE_VERSION=20
```

**⚠️ IMPORTANTE**: Reemplaza `https://tu-backend.railway.app` con la URL real de Railway del Paso 1.4

### 2.4 Deploy

1. Haz clic en **"Deploy"**
2. Espera 1-2 minutos
3. Vercel te dará una URL: `https://tu-app.vercel.app`

### 2.5 Actualizar CORS en el Backend

Ahora que tienes la URL del frontend, necesitas actualizar la variable de entorno en Railway:

1. Ve a Railway
2. Variables → Edita `FRONTEND_URL`
3. Cambia a: `https://tu-app.vercel.app`
4. Railway hará redeploy automáticamente

---

## ✅ PASO 3: Verificar que Todo Funciona

### 3.1 Prueba el Backend

```bash
curl https://tu-backend.railway.app/api/health
```

Debería responder: `{"ok": true}`

### 3.2 Prueba el Frontend

1. Abre `https://tu-app.vercel.app` en tu navegador
2. Intenta hacer login
3. Si todo funciona correctamente, ¡felicidades! 🎉

### 3.3 Solución de Problemas

Si el frontend no se conecta al backend:

**Error de CORS:**
```javascript
// En server/index.js, verifica que tengas:
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
```

**Error de Variables de Entorno:**
1. Verifica en Vercel que `VITE_API_URL` esté correctamente configurada
2. Verifica en Railway que todas las variables estén configuradas
3. Haz redeploy si cambiaste algo

---

## 🔄 PASO 4: Configurar Deploy Automático

### 4.1 En Railway

Railway ya está configurado para deploy automático desde Git. Cada vez que hagas push a `develop`:

```bash
git add .
git commit -m "feat: nueva funcionalidad"
git push origin develop
```

Railway detectará el cambio y hará deploy automáticamente.

### 4.2 En Vercel

Igual que Railway, Vercel ya está configurado para deploy automático.

---

## 🎨 PASO 5: Dominio Personalizado (Opcional)

### 5.1 Configurar dominio en Vercel

1. Compra un dominio (ej: `tuempresa.com`)
2. En Vercel → Settings → Domains
3. Agrega tu dominio: `tuempresa.com`
4. Configura los DNS según las instrucciones de Vercel

### 5.2 Actualizar variables

Si cambias el dominio del frontend, actualiza en Railway:
- `FRONTEND_URL=https://tuempresa.com`

Si cambias el dominio del backend en Railway, actualiza en Vercel:
- `VITE_API_URL=https://api.tuempresa.com`

---

## 📊 PASO 6: Monitoreo

### Ver logs en Railway

```bash
# En el dashboard de Railway
→ Ve a tu servicio
→ Pestaña "Deployments"
→ Click en el deployment activo
→ Ver logs en tiempo real
```

### Ver logs en Vercel

```bash
# En el dashboard de Vercel
→ Ve a tu proyecto
→ Pestaña "Deployments"
→ Click en el deployment activo
→ Ver "Function Logs"
```

---

## 💰 COSTOS

### Railway (Backend)
- **Plan Hobby**: $5/mes de crédito gratis
- Después: ~$5-10/mes dependiendo del uso

### Vercel (Frontend)
- **Plan Hobby**: 100% GRATIS
- Incluye:
  - 100 GB bandwidth
  - Builds ilimitados
  - Dominios ilimitados

### AWS RDS (Base de Datos)
- Ya lo tienes configurado
- Costo actual: según tu plan de AWS

**Total estimado**: $5-10/mes (solo Railway)

---

## 🆘 TROUBLESHOOTING

### Error: "Cannot connect to database"

**Solución**:
1. Ve a AWS RDS Security Groups
2. Asegúrate de que Railway tenga acceso:
   - Permite todas las IPs: `0.0.0.0/0` (solo para desarrollo)
   - O agrega las IPs de Railway específicamente

### Error: "CORS policy blocking"

**Solución**:
1. Verifica que `FRONTEND_URL` en Railway sea correcta
2. Agrega CORS en `server/index.js`:

```javascript
app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://tu-app.vercel.app',
    process.env.FRONTEND_URL
  ],
  credentials: true
}));
```

### Error: "Environment variable not found"

**Solución**:
1. Verifica que todas las variables estén en el dashboard
2. Haz redeploy después de agregar variables
3. Las variables en Vercel deben empezar con `VITE_`

---

## 📚 RECURSOS ÚTILES

- [Railway Docs](https://docs.railway.app/)
- [Vercel Docs](https://vercel.com/docs)
- [Vite Environment Variables](https://vitejs.dev/guide/env-and-mode.html)

---

## 🎉 ¡LISTO!

Tu aplicación ahora está en producción con:
- ✅ Frontend rápido y escalable en Vercel
- ✅ Backend confiable en Railway
- ✅ Base de datos segura en AWS RDS
- ✅ Deploy automático desde Git
- ✅ SSL/HTTPS automático

**¡Felicidades! Tu CRM está en la nube** 🚀



