#!/bin/bash

echo "🔧 Arreglando el frontend para que funcione en puerto 5173..."

# Ir al directorio del cliente
cd /Users/mariaorozco/crm-sistema/client

echo "📦 Limpiando node_modules y package-lock.json..."
rm -rf node_modules package-lock.json

echo "🔄 Reinstalando dependencias con versiones compatibles..."
npm install

echo "🚀 Iniciando servidor de desarrollo en puerto 5173..."
npm run dev
