import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  
  // Configuración para producción
  build: {
    outDir: 'dist',
    sourcemap: false,
    minify: 'esbuild', // Usar esbuild en lugar de terser para compatibilidad
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          icons: ['react-icons/fi']
        }
      }
    }
  },
  
  // Variables de entorno
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development')
  },
  
  // Servidor de desarrollo
  server: {
    port: 5173,
    host: '0.0.0.0', // Permitir conexiones desde cualquier IP
    strictPort: true, // Falla si el puerto está ocupado en lugar de cambiar
    proxy: {
      '/api': {
        target: process.env.VITE_API_URL || 'http://192.168.1.8:3000',
        changeOrigin: true,
        secure: false
      }
    }
  },
  
  // Preview (para testing de build)
  preview: {
    port: 4173,
    host: true
  }
})
