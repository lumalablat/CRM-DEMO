# 🔐 Sistema de Recuperación de Contraseña - Fokuss CRM

## 📋 Requisitos Previos

1. **MySQL ejecutándose** en tu sistema
2. **Node.js** versión 20.19+ o 22.12+
3. **Cuenta de Gmail** para envío de emails

## 🗄️ Configuración de la Base de Datos

### 1. Crear la tabla de tokens de recuperación

Ejecuta este comando SQL en tu base de datos MySQL:

```sql
USE crm_sistema;

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  token VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_token (token),
  INDEX idx_expires_at (expires_at)
);
```

O ejecuta el archivo SQL:
```bash
mysql -u root -p crm_sistema < database/password_reset_table.sql
```

## ⚙️ Configuración del Servidor

### 1. Crear archivo .env en la carpeta server/

```bash
cd server
cp .env.example .env
```

### 2. Editar el archivo .env con tus credenciales:

```env
# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password_mysql
DB_NAME=crm_sistema

# JWT Configuration
JWT_SECRET=tu_jwt_secret_super_seguro_aqui
JWT_EXPIRES_IN=24h

# Email Configuration (Gmail)
EMAIL_USER=tu_email@gmail.com
EMAIL_PASSWORD=tu_contraseña_de_aplicacion

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Server Configuration
PORT=3001
```

## 📧 Configuración de Gmail

### 1. Habilitar verificación en dos pasos en tu cuenta de Gmail

### 2. Generar contraseña de aplicación:

1. Ve a **Configuración de Google Account**
2. **Seguridad** → **Verificación en dos pasos**
3. **Contraseñas de aplicación**
4. Genera una nueva contraseña para "CRM Sistema"
5. Copia la contraseña generada (16 caracteres)

### 3. Usar la contraseña de aplicación en .env:

```env
EMAIL_PASSWORD=abcd efgh ijkl mnop
```

## 🚀 Ejecutar el Sistema

### 1. Instalar dependencias del servidor:
```bash
cd server
npm install
```

### 2. Instalar dependencias del cliente:
```bash
cd client
npm install
```

### 3. Ejecutar ambos servidores:
```bash
# Terminal 1 - Servidor
cd server
npm run dev

# Terminal 2 - Cliente
cd client
npm run dev
```

## 🔗 Endpoints Disponibles

### Recuperación de Contraseña:
- `POST /api/auth/forgot-password` - Solicitar enlace de recuperación
- `POST /api/auth/reset-password` - Resetear contraseña con token
- `POST /api/auth/change-password` - Cambiar contraseña (usuario autenticado)

### Parámetros:

#### Forgot Password:
```json
{
  "email": "usuario@email.com"
}
```

#### Reset Password:
```json
{
  "token": "token_recibido_por_email",
  "newPassword": "nueva_contraseña"
}
```

#### Change Password:
```json
{
  "currentPassword": "contraseña_actual",
  "newPassword": "nueva_contraseña"
}
```

## 🎯 Flujo de Usuario

### 1. Usuario olvida contraseña:
   - Va a `/forgot-password`
   - Ingresa su email
   - Recibe email con enlace de recuperación

### 2. Usuario hace clic en enlace:
   - Es redirigido a `/reset-password?token=abc123`
   - Ingresa nueva contraseña
   - Contraseña se actualiza en la base de datos
   - Recibe email de confirmación
   - Es redirigido al login

### 3. Usuario autenticado cambia contraseña:
   - Va a perfil o configuración
   - Ingresa contraseña actual y nueva
   - Recibe email de confirmación

## 🔒 Características de Seguridad

- **Tokens únicos**: Cada solicitud genera un token único de 32 caracteres
- **Expiración**: Los tokens expiran en 1 hora
- **Uso único**: Cada token solo puede usarse una vez
- **Encriptación**: Las contraseñas se encriptan con bcrypt (12 salt rounds)
- **Validación**: Verificación de contraseña actual antes de cambiar
- **Notificaciones**: Email de confirmación al cambiar contraseña

## 🐛 Solución de Problemas

### Error: "Can't connect to local MySQL server"
```bash
# Iniciar MySQL en macOS
brew services start mysql

# O en Linux
sudo systemctl start mysql
```

### Error: "Email no enviado"
1. Verificar credenciales de Gmail en .env
2. Verificar que la verificación en dos pasos esté habilitada
3. Usar contraseña de aplicación, no la contraseña normal

### Error: "Token inválido"
1. Verificar que la tabla `password_reset_tokens` existe
2. Verificar que el token no haya expirado (1 hora)
3. Verificar que el token no haya sido usado

## 📱 URLs del Frontend

- **Login**: `/login`
- **Olvidé contraseña**: `/forgot-password`
- **Resetear contraseña**: `/reset-password?token=abc123`

## ✨ Funcionalidades Implementadas

- ✅ Solicitud de recuperación de contraseña
- ✅ Envío de email con enlace seguro
- ✅ Reset de contraseña con token
- ✅ Cambio de contraseña para usuarios autenticados
- ✅ Emails de confirmación
- ✅ Validaciones de seguridad
- ✅ Interfaz de usuario moderna y responsive
- ✅ Manejo de errores y estados de carga
- ✅ Redirecciones automáticas
- ✅ Tokens seguros y únicos

## 🎨 Personalización

### Cambiar colores del email:
Edita `server/services/emailService.js` y modifica los colores CSS:
- `#00312D` - Color principal
- `#CCFF26` - Color de acento
- `#CCDD26` - Color de botones

### Cambiar proveedor de email:
Modifica `server/services/emailService.js`:
```javascript
const transporter = nodemailer.createTransporter({
  service: 'outlook', // o 'yahoo', 'hotmail', etc.
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});
```

## 📞 Soporte

Si tienes problemas:
1. Verifica que MySQL esté ejecutándose
2. Verifica las credenciales en .env
3. Revisa los logs del servidor
4. Verifica que la tabla se haya creado correctamente
