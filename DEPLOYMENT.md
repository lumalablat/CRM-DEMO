# 🚀 GUÍA DE DEPLOYMENT - FOKUSS APP

## 📋 PREPARACIÓN PARA PRODUCCIÓN

### 1. Variables de Entorno de Producción

Crea un archivo `.env` en el servidor con:

```env
# Base de datos (usar tu AWS RDS actual)
DB_HOST=your-production-db-host.amazonaws.com
DB_USER=your-production-db-user
DB_PASSWORD=your-production-db-password
DB_NAME=your-production-db-name
DB_PORT=3306

# JWT Secret (generar uno nuevo para producción)
JWT_SECRET=your-super-secret-production-jwt-key-change-this

# CORS Origins (dominios permitidos)
CORS_ORIGIN=https://yourdomain.com,https://www.yourdomain.com

# Email configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Environment
NODE_ENV=production
PORT=3001
```

### 2. Configuración del Frontend

En `client/.env.production`:

```env
VITE_API_URL=https://api.yourdomain.com
VITE_APP_NAME=Luma APP
VITE_APP_VERSION=1.0.0
```

## 🌐 OPCIONES DE DEPLOYMENT

### OPCIÓN 1: VERCEL (RECOMENDADA)

#### Frontend (Vercel):
1. Conectar GitHub a Vercel
2. Importar proyecto
3. Configurar build: `npm run build`
4. Directorio de salida: `dist`
5. Variables de entorno en dashboard

#### Backend (Railway/Render):
1. Conectar GitHub a Railway
2. Seleccionar carpeta `server/`
3. Variables de entorno en dashboard
4. Deploy automático

### OPCIÓN 2: VPS (DigitalOcean)

#### Servidor Ubuntu:
```bash
# Instalar Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Instalar PM2 para gestión de procesos
sudo npm install -g pm2

# Clonar proyecto
git clone https://github.com/lumalablat/luma_demo-app.git
cd luma_demo-app

# Instalar dependencias
npm install
cd server && npm install
cd ../client && npm install

# Build del frontend
npm run build

# Configurar Nginx
sudo apt install nginx
```

#### Configuración Nginx:
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # Frontend
    location / {
        root /var/www/luma_demo-app/client/dist;
        try_files $uri $uri/ /index.html;
    }
    
    # API Backend
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 🔒 SSL/HTTPS con Let's Encrypt

```bash
# Instalar Certbot
sudo apt install certbot python3-certbot-nginx

# Obtener certificado SSL
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

## 📱 CONFIGURACIÓN DE DOMINIO

### 1. Comprar Dominio
- **Namecheap**: ~$10/año
- **GoDaddy**: ~$12/año  
- **Google Domains**: ~$12/año

### 2. Configurar DNS
```
Tipo    Nombre    Valor
A       @         IP_DEL_SERVIDOR
A       www       IP_DEL_SERVIDOR
CNAME   api       yourdomain.com
```

### 3. Para Vercel/Netlify
```
Tipo    Nombre    Valor
CNAME   @         vercel-deployment-url
CNAME   www       vercel-deployment-url
```

## 🔧 SCRIPTS ÚTILES

### PM2 (Gestión de procesos):
```bash
# Iniciar aplicación
pm2 start server/index.js --name "luma_demo-api"

# Ver logs
pm2 logs luma_demo-api

# Reiniciar
pm2 restart luma_demo-api

# Auto-start en boot
pm2 startup
pm2 save
```

### Build y Deploy:
```bash
# Script completo de deployment
#!/bin/bash
cd /var/www/luma_demo-app
git pull origin main
cd client
npm install
npm run build
cd ../server
npm install
pm2 restart luma_demo-api
```

## 📊 MONITOREO

### Logs importantes:
- **Nginx**: `/var/log/nginx/access.log`
- **PM2**: `pm2 logs`
- **Sistema**: `journalctl -u nginx`

### Métricas:
- **Uptime**: `uptime`
- **Memoria**: `free -h`
- **Disco**: `df -h`
- **Procesos**: `pm2 status`
