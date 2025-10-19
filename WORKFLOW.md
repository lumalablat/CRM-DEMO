# 🔄 Workflow de Desarrollo - CRM Sistema

## 📋 Estructura de Ramas

### 🌟 `main` - Producción
- **Propósito**: Código estable y probado listo para producción
- **Deploy**: Automático a dominio de producción
- **Protección**: Solo acepta cambios via Pull Request desde `develop`
- **Estado**: Siempre debe estar funcional y sin errores

### 🚀 `develop` - Desarrollo e Integración  
- **Propósito**: Integración de nuevas funcionalidades y testing
- **Deploy**: Automático a ambiente de staging/testing
- **Origen**: Recibe merges de feature branches
- **Destino**: Se mergea a `main` después de testing exitoso

## 🔄 Flujo de Trabajo

### 1. **Desarrollo de Nueva Funcionalidad**
```bash
# Crear rama feature desde develop
git checkout develop
git pull origin develop
git checkout -b feature/nombre-funcionalidad

# Desarrollar y hacer commits
git add .
git commit -m "feat: descripción de la funcionalidad"

# Subir rama feature
git push -u origin feature/nombre-funcionalidad
```

### 2. **Integración a Develop**
```bash
# Crear Pull Request: feature/nombre-funcionalidad → develop
# Después del review y merge, eliminar rama feature
git checkout develop
git pull origin develop
git branch -d feature/nombre-funcionalidad
```

### 3. **Testing en Develop**
- ✅ Probar funcionalidades en ambiente de staging
- ✅ Verificar integración con otras funcionalidades  
- ✅ Ejecutar tests automatizados
- ✅ Validar con stakeholders

### 4. **Release a Producción**
```bash
# Solo después de testing exitoso en develop
# Crear Pull Request: develop → main
# Después del merge automático deploy a producción
```

## 🌿 Tipos de Ramas

### **Feature Branches** 🎯
```bash
feature/nueva-funcionalidad
feature/mejora-ui
feature/integracion-api
```

### **Hotfix Branches** 🚨 (Emergencias en producción)
```bash
# Crear desde main para fixes críticos
git checkout main
git checkout -b hotfix/correccion-critica

# Después del fix, mergear a main Y develop
```

### **Release Branches** 📦 (Opcional para releases grandes)
```bash
# Para preparar releases con múltiples features
git checkout develop
git checkout -b release/v1.2.0
```

## 🔒 Protecciones Configuradas

### **Rama `main`**
- ❌ Push directo bloqueado
- ✅ Solo Pull Requests desde `develop`
- ✅ Require review antes de merge
- ✅ Require status checks (CI/CD)

### **Rama `develop`**
- ✅ Push directo permitido para hotfixes
- ✅ Recibe merges de feature branches
- ✅ Deploy automático a staging

## 📊 Ambientes de Deploy

| Rama | Ambiente | URL | Propósito |
|------|----------|-----|-----------|
| `main` | **Producción** | `https://crm.luma_demo.com` | Usuarios finales |
| `develop` | **Staging** | `https://staging.crm.luma_demo.com` | Testing interno |

## ✅ Mejores Prácticas

### **Commits** 📝
```bash
feat: nueva funcionalidad
fix: corrección de bug  
docs: actualización documentación
style: cambios de formato
refactor: refactorización de código
test: agregar/modificar tests
chore: tareas de mantenimiento
```

### **Pull Requests** 🔄
- Título descriptivo y claro
- Descripción detallada de cambios
- Screenshots/videos si aplica
- Asignar reviewers apropiados
- Linkear issues relacionados

### **Testing** 🧪
- Probar localmente antes de push
- Verificar en staging antes de producción
- Ejecutar tests automatizados
- Validar con datos reales en staging

## 🚀 Comandos Útiles

### **Setup Inicial**
```bash
# Clonar repositorio
git clone https://github.com/lumalablat/luma_demo-app.git
cd luma_demo-app

# Configurar ramas
git checkout main
git pull origin main
git checkout develop
git pull origin develop
```

### **Desarrollo Diario**
```bash
# Actualizar develop
git checkout develop
git pull origin develop

# Crear feature branch
git checkout -b feature/mi-funcionalidad

# Trabajo diario
git add .
git commit -m "feat: progreso en funcionalidad"
git push origin feature/mi-funcionalidad
```

### **Limpieza**
```bash
# Ver ramas locales
git branch

# Eliminar ramas merged
git branch -d feature/funcionalidad-completada

# Sincronizar con remoto
git remote prune origin
```

---

## 📞 Soporte

Si tienes dudas sobre el workflow:
1. Revisa esta documentación
2. Consulta con el team lead
3. Crea un issue en GitHub

**¡Mantengamos el código limpio y el flujo organizado! 🎯**
