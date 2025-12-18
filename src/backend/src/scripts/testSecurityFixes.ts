/**
 * Script de Teste de Correções de Segurança
 * Valida que todas as vulnerabilidades foram corrigidas
 */

// IMPORTANTE: Carregar dotenv ANTES de qualquer import que use process.env
import dotenv from 'dotenv';
dotenv.config();

// Agora importar os módulos que dependem de .env
import { validatePasswordStrength, hmac, decrypt } from '../utils/encryption';
import bcrypt from 'bcrypt';

console.log('🔐 Testando Correções de Segurança Criptográfica\n');

let passedTests = 0;
let failedTests = 0;

// Teste 1: Validação de Senhas Comuns
console.log('📝 Teste 1: Validação de Senhas Comuns');
try {
  const weakPassword = validatePasswordStrength('password123');
  if (!weakPassword.isValid && weakPassword.errors.some(e => e.includes('password'))) {
    console.log('✅ Senha comum "password123" foi rejeitada');
    passedTests++;
  } else {
    console.log('❌ Senha comum "password123" NÃO foi rejeitada');
    failedTests++;
  }
} catch (error) {
  console.log(`❌ Erro no teste: ${error}`);
  failedTests++;
}

// Teste 2: Validação de Senha Forte
console.log('\n📝 Teste 2: Validação de Senha Forte');
try {
  const strongPassword = validatePasswordStrength('MyStr0ng!P@ssw0rd2024');
  if (strongPassword.isValid && strongPassword.strength === 'strong') {
    console.log('✅ Senha forte foi aceita');
    passedTests++;
  } else {
    console.log('❌ Senha forte foi rejeitada incorretamente');
    console.log(`   Erros: ${strongPassword.errors.join(', ')}`);
    failedTests++;
  }
} catch (error) {
  console.log(`❌ Erro no teste: ${error}`);
  failedTests++;
}

// Teste 3: HMAC Requer Chave Secreta
console.log('\n📝 Teste 3: HMAC Requer Chave Secreta');
try {
  // @ts-ignore - Testando propositalmente sem secret
  hmac('test data');
  console.log('❌ HMAC aceitou chamada sem chave secreta');
  failedTests++;
} catch (error) {
  if (error instanceof Error && error.message.includes('HMAC requer')) {
    console.log('✅ HMAC rejeitou chamada sem chave secreta');
    passedTests++;
  } else {
    console.log(`❌ Erro inesperado: ${error}`);
    failedTests++;
  }
}

// Teste 4: HMAC com Chave Secreta Funciona
console.log('\n📝 Teste 4: HMAC com Chave Secreta');
try {
  const result = hmac('test data', 'my-secret-key-for-hmac-only');
  if (result && result.length === 64) { // SHA-256 hex = 64 chars
    console.log('✅ HMAC com chave secreta funcionou');
    passedTests++;
  } else {
    console.log('❌ HMAC retornou resultado inválido');
    failedTests++;
  }
} catch (error) {
  console.log(`❌ Erro no teste: ${error}`);
  failedTests++;
}

// Teste 5: Validação de IV Inválido
console.log('\n📝 Teste 5: Validação de IV Inválido');
if (!process.env.ENCRYPTION_KEY) {
  console.log('⏭️  Pulado (ENCRYPTION_KEY não configurada)');
} else {
  try {
    // IV muito curto (apenas 2 bytes em hex = 4 chars)
    decrypt('abcd:1234567890abcdef1234567890abcdef:encrypteddata');
    console.log('❌ Decrypt aceitou IV inválido');
    failedTests++;
  } catch (error) {
    if (error instanceof Error && (error.message.includes('IV deve ter') || error.message.includes('não-hex'))) {
      console.log('✅ Decrypt rejeitou IV inválido (validação de formato ou tamanho)');
      passedTests++;
    } else {
      console.log(`❌ Erro inesperado: ${error}`);
      failedTests++;
    }
  }
}

// Teste 6: Validação de Formato Hex
console.log('\n📝 Teste 6: Validação de Formato Hex');
if (!process.env.ENCRYPTION_KEY) {
  console.log('⏭️  Pulado (ENCRYPTION_KEY não configurada)');
} else {
  try {
    // Caracteres não-hex
    decrypt('ZZZZ:1234567890abcdef1234567890abcdef:encrypteddata');
    console.log('❌ Decrypt aceitou caracteres não-hex');
    failedTests++;
  } catch (error) {
    if (error instanceof Error && error.message.includes('não-hex')) {
      console.log('✅ Decrypt rejeitou caracteres não-hex');
      passedTests++;
    } else {
      console.log(`❌ Erro inesperado: ${error}`);
      failedTests++;
    }
  }
}

// Teste 7: Bcrypt Dummy Hash Válido
console.log('\n📝 Teste 7: Bcrypt Dummy Hash Válido');
(async () => {
  try {
    const dummyHash = '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYqJQH5qK6e';
    const result = await bcrypt.compare('any_password', dummyHash);
    console.log('✅ Bcrypt dummy hash é válido (não causou erro)');
    console.log(`   Resultado: ${result} (esperado: false)`);
    passedTests++;
  } catch (error) {
    console.log(`❌ Bcrypt dummy hash causou erro: ${error}`);
    failedTests++;
  }

  // Teste 8: Validação de Senha com Padrões Simples
  console.log('\n📝 Teste 8: Validação de Senha com Padrões Simples');
  try {
    const numericOnly = validatePasswordStrength('12345678');
    if (!numericOnly.isValid && numericOnly.errors.some(e => e.includes('apenas números'))) {
      console.log('✅ Senha apenas numérica foi rejeitada');
      passedTests++;
    } else {
      console.log('❌ Senha apenas numérica NÃO foi rejeitada');
      failedTests++;
    }
  } catch (error) {
    console.log(`❌ Erro no teste: ${error}`);
    failedTests++;
  }

  // Teste 9: Validação de Senha com Caracteres Repetidos
  console.log('\n📝 Teste 9: Validação de Senha com Caracteres Repetidos');
  try {
    const repeated = validatePasswordStrength('aaaaaaaa');
    if (!repeated.isValid && repeated.errors.some(e => e.includes('repetidos'))) {
      console.log('✅ Senha com caracteres repetidos foi rejeitada');
      passedTests++;
    } else {
      console.log('❌ Senha com caracteres repetidos NÃO foi rejeitada');
      failedTests++;
    }
  } catch (error) {
    console.log(`❌ Erro no teste: ${error}`);
    failedTests++;
  }

  // Resumo Final
  console.log('\n' + '='.repeat(50));
  console.log('📊 RESUMO DOS TESTES');
  console.log('='.repeat(50));
  console.log(`✅ Testes Passados: ${passedTests}`);
  console.log(`❌ Testes Falhados: ${failedTests}`);
  console.log(`📈 Taxa de Sucesso: ${((passedTests / (passedTests + failedTests)) * 100).toFixed(1)}%`);
  
  if (failedTests === 0) {
    console.log('\n🎉 TODOS OS TESTES PASSARAM!');
    console.log('✅ Correções de segurança validadas com sucesso');
    process.exit(0);
  } else {
    console.log('\n⚠️  ALGUNS TESTES FALHARAM');
    console.log('❌ Revisar correções de segurança');
    process.exit(1);
  }
})();
