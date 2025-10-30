/**
 * Prova de Fogo - Verifica se as respostas do chatbot são precisas
 * Compara respostas do Gemini com dados reais do banco
 */

const pool = require('./dist/config/supabaseClient').default;

const API_URL = 'http://localhost:3000';
const EMAIL = 'engenheiro@comgas.com';
const PASSWORD = 'senha123';

// Cores para output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
};

async function login() {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(`Login falhou: ${data.error}`);
  return data.token;
}

async function askChatbot(token, question) {
  const response = await fetch(`${API_URL}/api/chatbot/message`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message: question }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(`Chatbot falhou: ${data.error}`);
  return data.reply;
}

async function getActualData(days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const query = `
    SELECT 
      COUNT(*) as total_leituras,
      SUM(calculated_kwh) as total_kwh,
      AVG(temperature_ida) as avg_temp_ida,
      AVG(temperature_retorno) as avg_temp_retorno,
      AVG(flow_rate_lpm) as avg_vazao,
      MAX(calculated_kwh) as max_kwh,
      MIN(calculated_kwh) as min_kwh
    FROM sensor_readings
    WHERE time >= $1
  `;

  const result = await pool.query(query, [startDate.toISOString()]);
  return result.rows[0];
}

function extractNumber(text, pattern) {
  const match = text.match(pattern);
  return match ? parseFloat(match[1].replace(',', '.')) : null;
}

function compareValues(actual, extracted, tolerance = 0.1) {
  if (extracted === null) return { match: false, diff: null };
  
  const diff = Math.abs(actual - extracted);
  const percentDiff = (diff / actual) * 100;
  const match = percentDiff <= tolerance;
  
  return { match, diff, percentDiff };
}

async function runAccuracyTest() {
  console.log('🔥 PROVA DE FOGO - Teste de Precisão do Chatbot');
  console.log('═══════════════════════════════════════════════════\n');

  try {
    // 1. Login
    console.log('🔐 Fazendo login...');
    const token = await login();
    console.log('✅ Login bem-sucedido\n');

    // 2. Buscar dados reais do banco
    console.log('📊 Buscando dados reais do banco (últimos 7 dias)...');
    const actualData = await getActualData(7);
    
    console.log('\n📈 DADOS REAIS DO BANCO:');
    console.log('─────────────────────────────────────────────────');
    console.log(`Total de leituras:        ${actualData.total_leituras}`);
    console.log(`Energia total:            ${parseFloat(actualData.total_kwh).toFixed(2)} kWh`);
    console.log(`Temp. média ida:          ${parseFloat(actualData.avg_temp_ida).toFixed(2)} °C`);
    console.log(`Temp. média retorno:      ${parseFloat(actualData.avg_temp_retorno).toFixed(2)} °C`);
    console.log(`Vazão média:              ${parseFloat(actualData.avg_vazao).toFixed(2)} L/min`);
    console.log(`Pico de energia:          ${parseFloat(actualData.max_kwh).toFixed(2)} kWh`);
    console.log(`Menor energia:            ${parseFloat(actualData.min_kwh).toFixed(2)} kWh`);
    console.log('─────────────────────────────────────────────────\n');

    // 3. Perguntar ao chatbot
    console.log('🤖 Perguntando ao chatbot...');
    const question = 'Qual foi meu consumo nos últimos 7 dias?';
    const chatbotResponse = await askChatbot(token, question);
    
    console.log('\n💬 RESPOSTA DO CHATBOT:');
    console.log('─────────────────────────────────────────────────');
    console.log(chatbotResponse);
    console.log('─────────────────────────────────────────────────\n');

    // 4. Extrair valores da resposta
    console.log('🔍 Extraindo valores da resposta...\n');
    
    const extracted = {
      leituras: extractNumber(chatbotResponse, /(\d+)\s*leituras?/i),
      energia: extractNumber(chatbotResponse, /(\d+[.,]\d+)\s*kWh/i),
      tempIda: extractNumber(chatbotResponse, /ida.*?(\d+[.,]\d+)\s*°C/i),
      tempRetorno: extractNumber(chatbotResponse, /retorno.*?(\d+[.,]\d+)\s*°C/i),
      vazao: extractNumber(chatbotResponse, /vazão.*?(\d+[.,]\d+)\s*L\/min/i),
      maxKwh: extractNumber(chatbotResponse, /pico.*?(\d+[.,]\d+)\s*kWh/i),
      minKwh: extractNumber(chatbotResponse, /menor.*?(\d+[.,]\d+)\s*kWh/i),
    };

    // 5. Comparar valores
    console.log('⚖️  COMPARAÇÃO (Tolerância: 0.1%):');
    console.log('═══════════════════════════════════════════════════\n');

    const tests = [
      {
        name: 'Total de Leituras',
        actual: parseInt(actualData.total_leituras),
        extracted: extracted.leituras,
        unit: '',
        tolerance: 0,
      },
      {
        name: 'Energia Total',
        actual: parseFloat(actualData.total_kwh),
        extracted: extracted.energia,
        unit: 'kWh',
        tolerance: 1,
      },
      {
        name: 'Temp. Média Ida',
        actual: parseFloat(actualData.avg_temp_ida),
        extracted: extracted.tempIda,
        unit: '°C',
        tolerance: 1,
      },
      {
        name: 'Temp. Média Retorno',
        actual: parseFloat(actualData.avg_temp_retorno),
        extracted: extracted.tempRetorno,
        unit: '°C',
        tolerance: 1,
      },
      {
        name: 'Vazão Média',
        actual: parseFloat(actualData.avg_vazao),
        extracted: extracted.vazao,
        unit: 'L/min',
        tolerance: 1,
      },
      {
        name: 'Pico de Energia',
        actual: parseFloat(actualData.max_kwh),
        extracted: extracted.maxKwh,
        unit: 'kWh',
        tolerance: 1,
      },
      {
        name: 'Menor Energia',
        actual: parseFloat(actualData.min_kwh),
        extracted: extracted.minKwh,
        unit: 'kWh',
        tolerance: 1,
      },
    ];

    let passedTests = 0;
    let totalTests = tests.length;

    tests.forEach((test) => {
      const comparison = compareValues(test.actual, test.extracted, test.tolerance);
      
      console.log(`${test.name}:`);
      console.log(`  Banco:    ${test.actual.toFixed(2)} ${test.unit}`);
      console.log(`  Chatbot:  ${test.extracted !== null ? test.extracted.toFixed(2) : 'NÃO ENCONTRADO'} ${test.unit}`);
      
      if (test.extracted === null) {
        console.log(`  ${colors.red}❌ FALHOU - Valor não encontrado na resposta${colors.reset}`);
      } else if (comparison.match) {
        console.log(`  ${colors.green}✅ PASSOU - Diferença: ${comparison.percentDiff.toFixed(2)}%${colors.reset}`);
        passedTests++;
      } else {
        console.log(`  ${colors.red}❌ FALHOU - Diferença: ${comparison.percentDiff.toFixed(2)}% (tolerância: ${test.tolerance}%)${colors.reset}`);
      }
      console.log('');
    });

    // 6. Resultado final
    console.log('═══════════════════════════════════════════════════');
    console.log(`\n📊 RESULTADO FINAL: ${passedTests}/${totalTests} testes passaram\n`);
    
    const accuracy = (passedTests / totalTests) * 100;
    
    if (accuracy === 100) {
      console.log(`${colors.green}🎉 PERFEITO! Precisão de 100%${colors.reset}`);
      console.log('O chatbot está respondendo com dados 100% corretos!\n');
    } else if (accuracy >= 80) {
      console.log(`${colors.yellow}⚠️  BOM! Precisão de ${accuracy.toFixed(1)}%${colors.reset}`);
      console.log('O chatbot está respondendo com boa precisão.\n');
    } else {
      console.log(`${colors.red}❌ ATENÇÃO! Precisão de ${accuracy.toFixed(1)}%${colors.reset}`);
      console.log('O chatbot precisa de ajustes.\n');
    }

  } catch (error) {
    console.error(`\n${colors.red}❌ Erro:${colors.reset}`, error.message);
  } finally {
    await pool.end();
  }
}

runAccuracyTest();
