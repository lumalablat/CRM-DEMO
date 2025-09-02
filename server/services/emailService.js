import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Configuración del transporter de email (modo test)
const transporter = nodemailer.createTransport({
  host: 'localhost',
  port: 1025,
  secure: false,
  ignoreTLS: true,
  auth: {
    user: 'test',
    pass: 'test'
  }
});

// Función para enviar email de recuperación de contraseña
export async function sendPasswordResetEmail(email, resetToken, resetUrl) {
  try {
    // En modo test, solo mostramos en consola
    console.log('📧 EMAIL DE RECUPERACIÓN (MODO TEST)');
    console.log('=====================================');
    console.log('Para:', email);
    console.log('Asunto: Recuperación de Contraseña - Fokuss CRM');
    console.log('Token:', resetToken);
    console.log('URL de recuperación:', resetUrl);
    console.log('=====================================');
    
    // También guardamos en un archivo de log para facilitar las pruebas
    const fs = await import('fs');
    const logEntry = `
=== EMAIL DE RECUPERACIÓN ===
Fecha: ${new Date().toISOString()}
Para: ${email}
Token: ${resetToken}
URL: ${resetUrl}
=============================
`;
    
    fs.appendFileSync('./email_logs.txt', logEntry);
    
    return true;
  } catch (error) {
    console.error('Error en modo test:', error);
    // En modo test, no fallamos si hay error
    return true;
  }
}

// Función para enviar email de confirmación de cambio de contraseña
export async function sendPasswordChangedEmail(email, userName) {
  try {
    // En modo test, solo mostramos en consola
    console.log('📧 EMAIL DE CONFIRMACIÓN (MODO TEST)');
    console.log('=====================================');
    console.log('Para:', email);
    console.log('Usuario:', userName);
    console.log('Asunto: Contraseña Cambiada - Fokuss CRM');
    console.log('=====================================');
    
    // También guardamos en un archivo de log
    const fs = await import('fs');
    const logEntry = `
=== EMAIL DE CONFIRMACIÓN ===
Fecha: ${new Date().toISOString()}
Para: ${email}
Usuario: ${userName}
=============================
`;
    
    fs.appendFileSync('./email_logs.txt', logEntry);
    
    return true;
  } catch (error) {
    console.error('Error en modo test:', error);
    // En modo test, no fallamos si hay error
    return true;
  }
}
