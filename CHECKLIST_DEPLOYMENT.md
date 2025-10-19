# ✅ Checklist de Deployment - Vercel + Railway

## 📝 Pre-Deployment

Antes de hacer deploy, verifica que:

- [ ] Todos los cambios estén commiteados en Git
- [ ] El código funcione correctamente en local
- [ ] Las pruebas pasen (si las tienes)
- [ ] El archivo `.env.example` esté actualizado
- [ ] No hayas commiteado el archivo `.env` real

```bash
# Verificar que .env no esté en Git
git status | grep ".env"
# No debería aparecer nada

# Verificar que .env.example esté actualizado
diff server/.env server/.env.example
```

---

## 🚂 PASO 1: Railway (Backend)

### 1.1 Crear Proyecto
- [ ] Cuenta creada en [railway.app](https://railway.app/)
- [ ] Proyecto nuevo creado
- [ ] Repositorio conectado

### 1.2 Configuración
- [ ] Root Directory: `server`
- [ ] Start Command: `npm run start:production`
- [ ] Healthcheck Path: `/api/health`

### 1.3 Variables de Entorno
Copia y pega en Railway → Variables:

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
```

- [ ] Todas las variables agregadas
- [ ] Deploy exitoso
- [ ] Backend respondiendo en: `https://______.railway.app/api/health`

### 1.4 Copiar URL del Backend
```
URL del backend: _______________________________
```

---

## 🌐 PASO 2: Vercel (Frontend)

### 2.1 Crear Proyecto
- [ ] Cuenta creada en [vercel.com](https://vercel.com/)
- [ ] Repositorio importado

### 2.2 Configuración
- [ ] Framework: Vite
- [ ] Root Directory: `client`
- [ ] Build Command: `npm run build`
- [ ] Output Directory: `dist`

### 2.3 Variables de Entorno
En Vercel → Settings → Environment Variables:

```env
VITE_API_URL=https://tu-backend.railway.app
NODE_VERSION=20
```

**⚠️ Reemplaza `https://tu-backend.railway.app` con la URL real del Paso 1.4**

- [ ] Variables agregadas
- [ ] Deploy exitoso
- [ ] Frontend respondiendo en: `https://______.vercel.app`

### 2.4 Copiar URL del Frontend
```
URL del frontend: _______________________________
```

---

## 🔄 PASO 3: Actualizar CORS

### 3.1 Actualizar Railway
- [ ] Ve a Railway → Variables
- [ ] Agrega o edita: `FRONTEND_URL=https://tu-frontend.vercel.app`
- [ ] Espera el redeploy automático

### 3.2 Verificar CORS en el código
Abre `server/index.js` y verifica:

```javascript
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
```

- [ ] CORS configurado correctamente

---

## ✅ PASO 4: Verificación Final

### 4.1 Backend
```bash
curl https://tu-backend.railway.app/api/health
```
- [ ] Responde: `{"ok": true}`

### 4.2 Frontend
Abre `https://tu-frontend.vercel.app` en el navegador:

- [ ] Página carga correctamente
- [ ] No hay errores en la consola del navegador (F12)
- [ ] Puedes hacer login
- [ ] Puedes navegar por el CRM
- [ ] Los datos se cargan desde la base de datos

### 4.3 Base de Datos
- [ ] AWS RDS permite conexiones desde Railway
- [ ] Security Group configurado correctamente
- [ ] Los datos se guardan correctamente

---

## 🔐 PASO 5: Seguridad

### 5.1 Cambiar JWT_SECRET
- [ ] Genera un nuevo secret para producción:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
- [ ] Actualiza `JWT_SECRET` en Railway

### 5.2 Verificar permisos de Base de Datos
- [ ] Usuario de base de datos tiene solo los permisos necesarios
- [ ] No usar el usuario `root` en producción (si es posible)

### 5.3 HTTPS
- [ ] Vercel tiene SSL automático ✅
- [ ] Railway tiene SSL automático ✅
- [ ] Todas las URLs usan `https://`

---

## 📊 PASO 6: Monitoreo

### 6.1 Railway
- [ ] Ver logs: Railway Dashboard → Deployments → View Logs
- [ ] No hay errores críticos

### 6.2 Vercel
- [ ] Ver logs: Vercel Dashboard → Deployments → Function Logs
- [ ] No hay errores en el build

### 6.3 Uptime Monitoring (Opcional)
Servicios gratuitos:
- [ ] [UptimeRobot](https://uptimerobot.com/) - Monitorea si tu sitio está caído
- [ ] [Sentry](https://sentry.io/) - Captura errores en producción

---

## 🚀 Deploy Automático

### 6.1 Git Push
```bash
git add .
git commit -m "feat: nueva funcionalidad"
git push origin develop
```

- [ ] Railway hace deploy automático
- [ ] Vercel hace deploy automático

### 6.2 Rollback (si algo sale mal)
- [ ] Railway: Deployments → Click en deployment anterior → "Redeploy"
- [ ] Vercel: Deployments → Click en deployment anterior → "Redeploy"

---

## 📝 NOTAS

### URLs de tu aplicación:
```
Frontend: https://______________________.vercel.app
Backend:  https://______________________.railway.app
```

### Dominios personalizados (después):
```
Frontend: https://______________________ (tu dominio)
Backend:  https://api.____________________ (tu dominio)
```

---

## 🆘 Si algo falla

### Backend no responde:
1. Ve a Railway → Logs
2. Busca errores
3. Verifica variables de entorno
4. Verifica conexión a base de datos

### Frontend no se conecta:
1. Ve a Vercel → Deployment → View Function Logs
2. Abre DevTools (F12) en el navegador
3. Ve a la pestaña "Network"
4. Revisa las peticiones a la API
5. Verifica CORS

### Base de datos no conecta:
1. Ve a AWS RDS → Security Groups
2. Asegúrate de permitir conexiones desde Railway
3. Verifica credenciales en Railway

---

## ✅ ¡DEPLOYMENT COMPLETADO!

Si marcaste todas las casillas, ¡tu aplicación está en producción! 🎉

**Próximos pasos:**
- [ ] Comprar dominio personalizado (opcional)
- [ ] Configurar monitoreo de errores
- [ ] Configurar backups de base de datos
- [ ] Agregar Google Analytics (opcional)



