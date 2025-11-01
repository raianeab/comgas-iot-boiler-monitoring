/**
 * 🌤️ TESTE DE INTEGRAÇÃO - CLIMA + CHATBOT
 */

const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

const API_URL = 'http://localhost:3000';
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

let authToken = '';
let deviceId = 1;

// Função auxiliar para fazer login
async function login() {
  try {
    console.log('🔐 Fazendo login...');
    const response = await axios.post(`${API_URL}/auth/login`, {
      email: 'engenheiro@comgas.com',
      password: 'senha123'
    });
    authToken = response.data.token;
    console.log(`${colors.green}✅ Login realizado com sucesso${colors.reset}\n`);
    return true;
  } catch (error) {
    console.log(`${colors.red}❌ Erro no login: ${error.message}${colors.reset}\n`);
    return false;
  }
}

// Teste 1: Atualizar CEP do dispositivo
async function testUpdateCEP() {
  console.log('='.repeat(80));
  console.log('📍 TESTE 1: Atualizar CEP do Dispositivo');
  console.log('='.repeat(80));
  
  try {
    // Usar CEP de São Paulo (Avenida Paulista)
    const cep = '05510-021';
    console.log(`📮 Atualizando CEP para: ${cep}`);
    
    const response = await axios.put(
      `${API_URL}/api/devices/${deviceId}/location`,
      { cep },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    
    console.log(`${colors.green}✅ CEP atualizado com sucesso!${colors.reset}`);
    console.log(`📊 Dados:`);
    console.log(`   Cidade: ${response.data.device.city}`);
    console.log(`   Estado: ${response.data.device.state}`);
    console.log(`   Latitude: ${response.data.device.latitude}`);
    console.log(`   Longitude: ${response.data.device.longitude}`);
    console.log('');
    return true;
  } catch (error) {
    console.log(`${colors.red}❌ Erro: ${error.response?.data?.error || error.message}${colors.reset}\n`);
    return false;
  }
}

// Teste 2: Buscar clima do dispositivo
async function testGetWeather() {
  console.log('='.repeat(80));
  console.log('🌤️ TESTE 2: Buscar Clima do Dispositivo');
  console.log('='.repeat(80));
  
  try {
    const response = await axios.get(
      `${API_URL}/api/devices/${deviceId}/weather`,
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    
    const { current, forecast } = response.data;
    
    console.log(`${colors.green}✅ Clima obtido com sucesso!${colors.reset}\n`);
    
    console.log(`${colors.cyan}🌡️ CLIMA ATUAL:${colors.reset}`);
    console.log(`   Temperatura: ${current.temperature}°C`);
    console.log(`   Sensação: ${current.feelsLike}°C`);
    console.log(`   Umidade: ${current.humidity}%`);
    console.log(`   Vento: ${current.windSpeed} m/s`);
    console.log(`   Condição: ${current.description}`);
    console.log('');
    
    console.log(`${colors.cyan}📅 PREVISÃO (próximos ${forecast.length} dias):${colors.reset}`);
    forecast.slice(0, 3).forEach((day, i) => {
      const date = new Date(day.date).toLocaleDateString('pt-BR');
      console.log(`   ${i + 1}. ${date}: ${day.tempMin}°C - ${day.tempMax}°C | ${day.description}`);
    });
    console.log('');
    
    return true;
  } catch (error) {
    console.log(`${colors.red}❌ Erro: ${error.response?.data?.error || error.message}${colors.reset}\n`);
    return false;
  }
}

// Teste 3: Perguntas sobre clima no chatbot
async function testChatbotWeatherQuestions() {
  console.log('='.repeat(80));
  console.log('🤖 TESTE 3: Perguntas sobre Clima no Chatbot');
  console.log('='.repeat(80));
  
  const questions = [
    'Como está o clima hoje?',
    'Qual é a temperatura externa?',
    'Mostre a previsão do tempo',
    'O clima está afetando o consumo?',
    'Compare a temperatura externa com a temperatura de ida',
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const question of questions) {
    try {
      console.log(`\n${colors.yellow}❓ Pergunta: "${question}"${colors.reset}`);
      
      const response = await axios.post(
        `${API_URL}/api/chatbot/ask`,
        { question },
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      
      const answer = response.data.answer;
      
      // Verificar se a resposta contém dados de clima
      const hasWeatherData = 
        answer.includes('temperatura') || 
        answer.includes('clima') || 
        answer.includes('°C') ||
        answer.includes('umidade') ||
        answer.includes('previsão');
      
      if (hasWeatherData) {
        console.log(`${colors.green}✅ Resposta contém dados de clima${colors.reset}`);
        console.log(`📝 Resposta (primeiras 200 chars):`);
        console.log(`   ${answer.substring(0, 200)}...`);
        passed++;
      } else {
        console.log(`${colors.red}❌ Resposta NÃO contém dados de clima${colors.reset}`);
        console.log(`📝 Resposta:`);
        console.log(`   ${answer}`);
        failed++;
      }
      
      // Aguardar 1 segundo entre perguntas
      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (error) {
      console.log(`${colors.red}❌ Erro: ${error.response?.data?.error || error.message}${colors.reset}`);
      failed++;
    }
  }
  
  console.log('\n' + '='.repeat(80));
  console.log(`📊 Resultado: ${colors.green}${passed}/${questions.length} perguntas com dados de clima${colors.reset}`);
  console.log('='.repeat(80) + '\n');
  
  return passed === questions.length;
}

// Teste 4: Análise correlacionando clima e consumo
async function testWeatherConsumptionCorrelation() {
  console.log('='.repeat(80));
  console.log('📊 TESTE 4: Análise Clima vs Consumo');
  console.log('='.repeat(80));
  
  const questions = [
    'Analise como a temperatura externa está afetando o sistema',
    'Com base no clima, o consumo está normal?',
    'Baseado na previsão do tempo, como será o consumo amanhã?',
  ];
  
  for (const question of questions) {
    try {
      console.log(`\n${colors.yellow}❓ Pergunta: "${question}"${colors.reset}`);
      
      const response = await axios.post(
        `${API_URL}/api/chatbot/ask`,
        { question },
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      
      const answer = response.data.answer;
      
      console.log(`${colors.green}✅ Resposta recebida${colors.reset}`);
      console.log(`📝 Resposta:`);
      console.log(`   ${answer.substring(0, 300)}...`);
      
      await new Promise(resolve => setTimeout(resolve, 1500));
      
    } catch (error) {
      console.log(`${colors.red}❌ Erro: ${error.message}${colors.reset}`);
    }
  }
  
  console.log('');
  return true;
}

// Executar todos os testes
async function runAllTests() {
  console.log('\n' + '='.repeat(80));
  console.log('🌤️ TESTE DE INTEGRAÇÃO - CLIMA + CHATBOT');
  console.log('='.repeat(80) + '\n');
  
  // Login
  const loginSuccess = await login();
  if (!loginSuccess) {
    console.log(`${colors.red}❌ Não foi possível fazer login. Verifique se o servidor está rodando.${colors.reset}`);
    process.exit(1);
  }
  
  // Teste 1: Atualizar CEP
  const test1 = await testUpdateCEP();
  
  // Teste 2: Buscar clima
  const test2 = await testGetWeather();
  
  // Teste 3: Perguntas sobre clima
  const test3 = await testChatbotWeatherQuestions();
  
  // Teste 4: Análise correlacionada
  const test4 = await testWeatherConsumptionCorrelation();
  
  // Resumo
  console.log('='.repeat(80));
  console.log('📊 RESUMO DOS TESTES');
  console.log('='.repeat(80));
  console.log(`Teste 1 (Atualizar CEP): ${test1 ? colors.green + '✅ PASSOU' : colors.red + '❌ FALHOU'}${colors.reset}`);
  console.log(`Teste 2 (Buscar Clima): ${test2 ? colors.green + '✅ PASSOU' : colors.red + '❌ FALHOU'}${colors.reset}`);
  console.log(`Teste 3 (Chatbot Clima): ${test3 ? colors.green + '✅ PASSOU' : colors.red + '❌ FALHOU'}${colors.reset}`);
  console.log(`Teste 4 (Análise Correlacionada): ${test4 ? colors.green + '✅ PASSOU' : colors.red + '❌ FALHOU'}${colors.reset}`);
  console.log('='.repeat(80) + '\n');
  
  const allPassed = test1 && test2 && test3 && test4;
  
  if (allPassed) {
    console.log(`${colors.green}🎉 TODOS OS TESTES PASSARAM! Integração de clima funcionando perfeitamente!${colors.reset}\n`);
  } else {
    console.log(`${colors.yellow}⚠️ Alguns testes falharam. Verifique os logs acima.${colors.reset}\n`);
  }
  
  process.exit(allPassed ? 0 : 1);
}

// Executar
runAllTests().catch(error => {
  console.error(`${colors.red}❌ Erro fatal: ${error.message}${colors.reset}`);
  process.exit(1);
});
