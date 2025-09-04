# 🔒 Configuración de Protecciones de Ramas

## 📋 Instrucciones para Configurar Branch Protection Rules

### 🌟 Protección para rama `main`

**Ir a:** `Settings` → `Branches` → `Add rule`

#### **Configuraciones Requeridas:**

1. **Branch name pattern:** `main`

2. **✅ Restrict pushes that create files larger than 100 MB**

3. **✅ Require a pull request before merging**
   - ✅ **Require approvals:** `1`
   - ✅ **Dismiss stale PR approvals when new commits are pushed**
   - ✅ **Require review from code owners**

4. **✅ Require status checks to pass before merging**
   - ✅ **Require branches to be up to date before merging**
   - **Status checks:** (se configurarán automáticamente con GitHub Actions)
     - `deploy-production`
     - `build`
     - `test`

5. **✅ Require conversation resolution before merging**

6. **✅ Require signed commits** (opcional pero recomendado)

7. **✅ Require linear history**

8. **✅ Include administrators** (aplicar reglas también a admins)

---

### 🚀 Protección para rama `develop`

**Ir a:** `Settings` → `Branches` → `Add rule`

#### **Configuraciones Requeridas:**

1. **Branch name pattern:** `develop`

2. **✅ Restrict pushes that create files larger than 100 MB**

3. **✅ Require status checks to pass before merging**
   - ✅ **Require branches to be up to date before merging**
   - **Status checks:**
     - `deploy-staging`
     - `build`
     - `test`

4. **✅ Require conversation resolution before merging**

5. **✅ Require linear history**

---

## 🔧 Configuración Automática via GitHub CLI

Si tienes GitHub CLI instalado, puedes usar estos comandos:

```bash
# Protección para main
gh api repos/:owner/:repo/branches/main/protection \
  --method PUT \
  --field required_status_checks='{"strict":true,"contexts":["build","test","deploy-production"]}' \
  --field enforce_admins=true \
  --field required_pull_request_reviews='{"required_approving_review_count":1,"dismiss_stale_reviews":true}' \
  --field restrictions=null

# Protección para develop  
gh api repos/:owner/:repo/branches/develop/protection \
  --method PUT \
  --field required_status_checks='{"strict":true,"contexts":["build","test","deploy-staging"]}' \
  --field enforce_admins=false \
  --field required_pull_request_reviews=null \
  --field restrictions=null
```

---

## 📊 Resultado Esperado

### **Rama `main`:**
- ❌ **Push directo:** BLOQUEADO
- ✅ **Pull Request:** REQUERIDO (con 1 approval)
- ✅ **Status checks:** REQUERIDOS
- ✅ **Deploy automático:** A producción

### **Rama `develop`:**
- ✅ **Push directo:** PERMITIDO (para hotfixes)
- ✅ **Merge de features:** PERMITIDO
- ✅ **Status checks:** REQUERIDOS
- ✅ **Deploy automático:** A staging

---

## 🚨 Importante

1. **Configurar después** de que GitHub Actions esté funcionando
2. **Los status checks** se agregarán automáticamente cuando se ejecuten los workflows
3. **Probar el flujo** antes de activar todas las protecciones
4. **Comunicar cambios** al equipo de desarrollo

---

## 📞 Soporte

Si necesitas ayuda con la configuración:
- **GitHub Docs:** [Branch Protection Rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/defining-the-mergeability-of-pull-requests/about-protected-branches)
- **GitHub CLI:** [gh api documentation](https://cli.github.com/manual/gh_api)
