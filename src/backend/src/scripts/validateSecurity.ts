/**
 * Script de Validação de Segurança
 * Verifica se todas as configurações de segurança estão corretas
 */

import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

interface SecurityCheck {
  name: string;
  status: 'pass' | 'fail' | 'warn';
  message: string;
}

const checks: SecurityCheck[] = [];

function addCheck(name: string, status: 'pass' | 'fail' | 'warn', message: string) {
  checks.push({ name, status, message });
}

console.log('🔒 Validando Configurações de Segurança...\n');

// 1. Verificar JWT_SECRET
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  addCheck('JWT_SECRET', 'fail', 'JWT_SECRET não está definida no .env');
} else if (jwtSecret.length < 32) {
  addCheck('JWT_SECRET', 'fail', `JWT_SECRET muito curta (${jwtSecret.length} caracteres). Mínimo: 32`);
} else if (jwtSecret === 'your_jwt_secret_here_minimum_32_characters_required') {
  addCheck('JWT_SECRET', 'fail', 'JWT_SECRET está usando valor de exemplo. Gere uma chave real!');
} else {
  addCheck('JWT_SECRET', 'pass', `JWT_SECRET configurada (${jwtSecret.length} caracteres)`);
}

// 2. Verificar ENCRYPTION_KEY
const encryptionKey = process.env.ENCRYPTION_KEY;
if (!encryptionKey) {
  addCheck('ENCRYPTION_KEY', 'fail', 'ENCRYPTION_KEY não está definida no .env');
} else if (encryptionKey.length !== 64) {
  addCheck('ENCRYPTION_KEY', 'fail', `ENCRYPTION_KEY deve ter 64 caracteres (${encryptionKey.length} encontrados)`);
} else if (encryptionKey === 'your_encryption_key_here_64_hex_characters_required') {
  addCheck('ENCRYPTION_KEY', 'fail', 'ENCRYPTION_KEY está usando valor de exemplo. Gere uma chave real!');
} else if (!/^[0-9a-f]{64}$/i.test(encryptionKey)) {
  addCheck('ENCRYPTION_KEY', 'fail', 'ENCRYPTION_KEY deve conter apenas caracteres hexadecimais');
} else {
  addCheck('ENCRYPTION_KEY', 'pass', 'ENCRYPTION_KEY configurada corretamente');
}

// 3. Verificar BCRYPT_ROUNDS
const bcryptRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
if (bcryptRounds < 10) {
  addCheck('BCRYPT_ROUNDS', 'warn', `BCRYPT_ROUNDS muito baixo (${bcryptRounds}). Recomendado: 12-14`);
} else if (bcryptRounds > 15) {
  addCheck('BCRYPT_ROUNDS', 'warn', `BCRYPT_ROUNDS muito alto (${bcryptRounds}). Pode causar lentidão`);
} else {
  addCheck('BCRYPT_ROUNDS', 'pass', `BCRYPT_ROUNDS configurado (${bcryptRounds})`);
}

// 4. Verificar NODE_ENV
const nodeEnv = process.env.NODE_ENV || 'development';
if (nodeEnv === 'production') {
  addCheck('NODE_ENV', 'pass', 'NODE_ENV=production');
  
  // Verificações adicionais para produção
  if (process.env.DATABASE_URL?.includes('localhost')) {
    addCheck('DATABASE_URL', 'warn', 'DATABASE_URL aponta para localhost em produção');
  }
} else {
  addCheck('NODE_ENV', 'warn', `NODE_ENV=${nodeEnv} (não é produção)`);
}

// 5. Verificar DATABASE_URL
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  addCheck('DATABASE_URL', 'fail', 'DATABASE_URL não está definida');
} else if (databaseUrl.startsWith('postgresql://') && databaseUrl.includes('@')) {
  addCheck('DATABASE_URL', 'pass', 'DATABASE_URL configurada');
} else {
  addCheck('DATABASE_URL', 'warn', 'DATABASE_URL pode estar incompleta');
}

// 6. Verificar se há senhas hardcoded (básico)
const envContent = JSON.stringify(process.env);
if (envContent.includes('password123') || envContent.includes('admin123')) {
  addCheck('Senhas Hardcoded', 'fail', 'Possíveis senhas fracas detectadas no .env');
} else {
  addCheck('Senhas Hardcoded', 'pass', 'Nenhuma senha óbvia detectada');
}

// Exibir resultados
console.log('Resultados:\n');

let passCount = 0;
let warnCount = 0;
let failCount = 0;

checks.forEach(check => {
  let icon = '';
  let color = '';
  
  switch (check.status) {
    case 'pass':
      icon = '✅';
      color = '\x1b[32m'; // Verde
      passCount++;
      break;
    case 'warn':
      icon = '⚠️ ';
      color = '\x1b[33m'; // Amarelo
      warnCount++;
      break;
    case 'fail':
      icon = '❌';
      color = '\x1b[31m'; // Vermelho
      failCount++;
      break;
  }
  
  console.log(`${icon} ${color}${check.name}\x1b[0m: ${check.message}`);
});

console.log('\n' + '='.repeat(60));
console.log(`Total: ${checks.length} verificações`);
console.log(`✅ Passou: ${passCount}`);
console.log(`⚠️  Avisos: ${warnCount}`);
console.log(`❌ Falhou: ${failCount}`);
console.log('='.repeat(60) + '\n');

if (failCount > 0) {
  console.log('❌ FALHA: Corrija os problemas acima antes de continuar!\n');
  console.log('Para gerar chaves seguras:');
  console.log('  JWT_SECRET:      openssl rand -base64 32');
  console.log('  ENCRYPTION_KEY:  openssl rand -hex 32\n');
  process.exit(1);
} else if (warnCount > 0) {
  console.log('⚠️  AVISO: Há avisos que devem ser revisados.\n');
  process.exit(0);
} else {
  console.log('✅ SUCESSO: Todas as verificações de segurança passaram!\n');
  process.exit(0);
}
