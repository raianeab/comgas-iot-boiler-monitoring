/**
 * Script para testar o envio de email
 * 
 * Execute: npx ts-node src/scripts/testEmail.ts
 */

import dotenv from 'dotenv';
import { sendAlarmEmail, testEmailConfiguration } from '../services/emailService';

// Carregar variáveis de ambiente
dotenv.config();

async function main() {
  console.log('🧪 Testando configuração de email...\n');

  // Debug: Verificar se variáveis foram carregadas
  console.log('🔍 Debug - Variáveis carregadas:');
  console.log('   EMAIL_SERVICE:', process.env.EMAIL_SERVICE || '❌ NÃO DEFINIDO');
  console.log('   EMAIL_USER:', process.env.EMAIL_USER || '❌ NÃO DEFINIDO');
  console.log('   EMAIL_PASSWORD:', process.env.EMAIL_PASSWORD ? '✅ DEFINIDO' : '❌ NÃO DEFINIDO');
  console.log('   EMAIL_FROM:', process.env.EMAIL_FROM || '❌ NÃO DEFINIDO');
  console.log('   EMAIL_FROM_NAME:', process.env.EMAIL_FROM_NAME || '❌ NÃO DEFINIDO');
  console.log('');

  // 1. Testar configuração
  console.log('1️⃣ Verificando configuração...');
  const isConfigValid = await testEmailConfiguration();
  
  if (!isConfigValid) {
    console.error('\n❌ Configuração de email inválida!');
    console.log('\n📝 Verifique se você configurou no .env:');
    console.log('   EMAIL_SERVICE=gmail');
    console.log('   EMAIL_USER=seu-email@gmail.com');
    console.log('   EMAIL_PASSWORD=sua-senha-de-app');
    console.log('   EMAIL_FROM=seu-email@gmail.com');
    console.log('   EMAIL_FROM_NAME=Sistema Comgas');
    process.exit(1);
  }

  console.log('✅ Configuração válida!\n');

  // 2. Solicitar email de destino
  const recipientEmail = process.env.TEST_EMAIL || process.env.EMAIL_USER;
  
  if (!recipientEmail) {
    console.error('❌ Defina TEST_EMAIL no .env ou use EMAIL_USER');
    process.exit(1);
  }

  console.log(`2️⃣ Enviando email de teste para: ${recipientEmail}\n`);

  // 3. Enviar email de teste
  const testAlarmData = {
    id: 999,
    name: 'Teste de Alarme - Temperatura Alta',
    metric: 'temp_ida',
    condition: 'greater_than',
    threshold: 80,
    currentValue: 95.5,
    severity: 'critical' as 'critical' | 'high' | 'medium' | 'low',
    deviceName: 'Dispositivo de Teste',
    timestamp: new Date(),
  };

  const success = await sendAlarmEmail(recipientEmail, testAlarmData);

  if (success) {
    console.log('\n✅ Email enviado com sucesso!');
    console.log('📧 Verifique sua caixa de entrada (e spam)');
  } else {
    console.log('\n❌ Falha ao enviar email');
    console.log('Verifique os logs acima para mais detalhes');
  }

  console.log('\n🎉 Teste concluído!');
}

main().catch(console.error);
