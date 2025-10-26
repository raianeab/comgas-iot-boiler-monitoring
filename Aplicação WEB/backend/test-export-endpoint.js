// Script para testar o endpoint de exportação
// Uso: node test-export-endpoint.js

const http = require('http');

// Configurações
const API_URL = 'localhost';
const API_PORT = 3000;

// Primeiro, fazer login para obter o token
function login() {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      email: 'admin@condominio.com',
      password: 'admin123'
    });

    const options = {
      hostname: API_URL,
      port: API_PORT,
      path: '/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          const response = JSON.parse(body);
          console.log('✅ Login bem-sucedido');
          console.log('Token:', response.token.substring(0, 20) + '...');
          resolve(response.token);
        } else {
          console.error('❌ Erro no login:', res.statusCode, body);
          reject(new Error('Falha no login'));
        }
      });
    });

    req.on('error', (error) => {
      console.error('❌ Erro de conexão:', error.message);
      reject(error);
    });

    req.write(data);
    req.end();
  });
}

// Testar exportação
function testExport(token) {
  return new Promise((resolve, reject) => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

    const data = JSON.stringify({
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      granularity: 'daily',
      metrics: ['energy', 'gas', 'temp_in', 'temp_out', 'flow'],
      format: 'csv'
    });

    const options = {
      hostname: API_URL,
      port: API_PORT,
      path: '/export/data',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Content-Length': data.length
      }
    };

    console.log('\n📤 Testando exportação...');
    console.log('Período:', startDate.toLocaleDateString(), 'a', endDate.toLocaleDateString());

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        console.log('\n📊 Resposta do servidor:');
        console.log('Status:', res.statusCode);
        console.log('Content-Type:', res.headers['content-type']);

        if (res.statusCode === 200) {
          console.log('✅ Exportação bem-sucedida!');
          console.log('Tamanho do arquivo:', body.length, 'bytes');
          console.log('\n📄 Primeiras linhas do CSV:');
          console.log(body.substring(0, 500));
          resolve();
        } else {
          console.error('❌ Erro na exportação:', res.statusCode);
          try {
            const error = JSON.parse(body);
            console.error('Mensagem:', error.error);
          } catch {
            console.error('Resposta:', body.substring(0, 200));
          }
          reject(new Error('Falha na exportação'));
        }
      });
    });

    req.on('error', (error) => {
      console.error('❌ Erro de conexão:', error.message);
      reject(error);
    });

    req.write(data);
    req.end();
  });
}

// Executar testes
async function runTests() {
  console.log('🧪 Iniciando testes do endpoint de exportação\n');
  console.log('🔗 API:', `http://${API_URL}:${API_PORT}`);
  
  try {
    // Teste 1: Verificar se o servidor está rodando
    console.log('\n1️⃣ Verificando se o servidor está rodando...');
    const token = await login();

    // Teste 2: Testar exportação
    console.log('\n2️⃣ Testando exportação de dados...');
    await testExport(token);

    console.log('\n✅ Todos os testes passaram!');
    console.log('\n💡 Dica: Se os testes passaram mas o frontend não funciona,');
    console.log('   verifique o console do navegador (F12) para mais detalhes.');
    
  } catch (error) {
    console.error('\n❌ Testes falhou:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('1. Verifique se o backend está rodando: npm run dev');
    console.log('2. Verifique se o banco de dados tem dados');
    console.log('3. Verifique as credenciais de login');
    console.log('4. Consulte TROUBLESHOOTING-EXPORTACAO.md para mais ajuda');
    process.exit(1);
  }
}

runTests();
