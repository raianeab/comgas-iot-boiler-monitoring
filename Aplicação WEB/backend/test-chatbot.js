/**
 * Teste do Chatbot com Gemini
 * 
 * Uso: node test-chatbot.js
 */

const API_URL = 'http://localhost:3000';

// Credenciais do usuário
const EMAIL = 'engenheiro@comgas.com';
const PASSWORD = 'senha123';

async function login() {
  console.log('🔐 Fazendo login...\n');
  
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(`Login falhou: ${data.error}`);
  }

  console.log('✅ Login bem-sucedido!\n');
  return data.token;
}

async function testHealthCheck(token) {
  console.log('1️⃣  Health Check...');
  
  const response = await fetch(`${API_URL}/api/chatbot/health`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });

  const data = await response.json();
  
  if (response.ok) {
    console.log('   ✅ Status:', data.status);
    console.log('   ✅ Gemini:', data.geminiConfigured ? 'Configurado' : 'Não configurado');
    return true;
  } else {
    console.log('   ❌ Erro:', data.error);
    return false;
  }
}

async function testSuggestions(token) {
  console.log('\n2️⃣  Sugestões...');
  
  const response = await fetch(`${API_URL}/api/chatbot/suggestions`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });

  const data = await response.json();
  
  if (response.ok) {
    console.log('   ✅ Sugestões disponíveis:');
    data.suggestions.forEach((s, i) => {
      console.log(`      ${i + 1}. ${s}`);
    });
    return true;
  } else {
    console.log('   ❌ Erro:', data.error);
    return false;
  }
}

async function testMessage(token, message) {
  console.log(`\n3️⃣  Pergunta: "${message}"`);
  console.log('   ⏳ Aguardando resposta do Gemini...\n');
  
  const response = await fetch(`${API_URL}/api/chatbot/message`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message }),
  });

  const data = await response.json();
  
  if (response.ok) {
    console.log('   ✅ Resposta:');
    console.log('   ─────────────────────────────────────────────────');
    console.log('   ' + data.reply.split('\n').join('\n   '));
    console.log('   ─────────────────────────────────────────────────');
    return true;
  } else {
    console.log('   ❌ Erro:', data.error);
    return false;
  }
}

async function main() {
  console.log('🤖 Teste do Chatbot RAG com Gemini');
  console.log('═══════════════════════════════════════════════════\n');

  try {
    // Login
    const token = await login();

    // Health Check
    const healthOk = await testHealthCheck(token);
    if (!healthOk) {
      console.log('\n❌ Health check falhou.');
      return;
    }

    // Sugestões
    await testSuggestions(token);

    // Mensagem de teste
    await testMessage(token, 'Qual foi meu consumo nos últimos 7 dias?');

    console.log('\n═══════════════════════════════════════════════════');
    console.log('✅ Testes concluídos!\n');
  } catch (error) {
    console.error('\n❌ Erro:', error.message);
    process.exit(1);
  }
}

main();
