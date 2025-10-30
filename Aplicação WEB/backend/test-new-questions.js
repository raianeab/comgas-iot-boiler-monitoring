/**
 * Teste de Acurácia - Novas Perguntas
 */

const pool = require('./dist/config/supabaseClient').default;

const API_URL = 'http://localhost:3000';
const EMAIL = 'engenheiro@comgas.com';
const PASSWORD = 'senha123';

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

async function getActualData() {
  // 1. Status atual (última leitura)
  const latestQuery = `
    SELECT 
      time,
      temperature_ida,
      temperature_retorno,
      flow_rate_lpm,
      calculated_kwh
    FROM sensor_readings
    ORDER BY time DESC
    LIMIT 1
  `;
  const latest = await pool.query(latestQuery);

  // 2. Alertas de hoje
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const alertsQuery = `
    SELECT COUNT(*) as total
    FROM alerts
    WHERE timestamp >= $1
  `;
  const alerts = await pool.query(alertsQuery, [today.toISOString()]);

  // 3. Consumo do mês atual
  const firstDayOfMonth = new Date();
  firstDayOfMonth.setDate(1);
  firstDayOfMonth.setHours(0, 0, 0, 0);
  
  const monthQuery = `
    SELECT 
      calculated_kwh as max_kwh,
      time as max_time
    FROM sensor_readings
    WHERE time >= $1
    ORDER BY calculated_kwh DESC
    LIMIT 1
  `;
  const month = await pool.query(monthQuery, [firstDayOfMonth.toISOString()]);

  // 4. Consumo da semana
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  
  const weekQuery = `
    SELECT SUM(calculated_kwh) as total_kwh
    FROM sensor_readings
    WHERE time >= $1
  `;
  const week = await pool.query(weekQuery, [weekAgo.toISOString()]);

  // 5. Semana anterior
  const twoWeeksAgo = new Date();
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
  
  const prevWeekQuery = `
    SELECT SUM(calculated_kwh) as total_kwh
    FROM sensor_readings
    WHERE time >= $1 AND time < $2
  `;
  const prevWeek = await pool.query(prevWeekQuery, [twoWeeksAgo.toISOString(), weekAgo.toISOString()]);

  return {
    latest: latest.rows[0],
    alertsToday: parseInt(alerts.rows[0].total),
    monthMax: month.rows[0],
    weekTotal: parseFloat(week.rows[0].total_kwh || 0),
    prevWeekTotal: parseFloat(prevWeek.rows[0].total_kwh || 0),
  };
}

async function testQuestion(token, question, expectedInfo) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📝 PERGUNTA: ${question}`);
  console.log('─'.repeat(60));
  
  const response = await askChatbot(token, question);
  
  console.log('🤖 RESPOSTA:');
  console.log(response);
  console.log('─'.repeat(60));
  
  if (expectedInfo) {
    console.log('📊 DADOS ESPERADOS:');
    console.log(expectedInfo);
  }
  
  return response;
}

async function runTests() {
  console.log('🧪 TESTE DE ACURÁCIA - NOVAS PERGUNTAS');
  console.log('═'.repeat(60));

  try {
    // Login
    console.log('\n🔐 Fazendo login...');
    const token = await login();
    console.log('✅ Login bem-sucedido');

    // Buscar dados reais
    console.log('\n📊 Buscando dados reais do banco...');
    const actualData = await getActualData();
    
    console.log('\n📈 DADOS REAIS:');
    console.log('─'.repeat(60));
    console.log('Última leitura:', actualData.latest ? new Date(actualData.latest.time).toLocaleString('pt-BR') : 'N/A');
    console.log('Temp. ida atual:', actualData.latest ? `${actualData.latest.temperature_ida.toFixed(1)} °C` : 'N/A');
    console.log('Alertas hoje:', actualData.alertsToday);
    console.log('Consumo semana:', actualData.weekTotal.toFixed(2), 'kWh');
    console.log('Consumo semana anterior:', actualData.prevWeekTotal.toFixed(2), 'kWh');
    const weekChange = actualData.prevWeekTotal > 0 
      ? ((actualData.weekTotal - actualData.prevWeekTotal) / actualData.prevWeekTotal * 100).toFixed(1)
      : 'N/A';
    console.log('Variação:', weekChange !== 'N/A' ? `${weekChange}%` : 'N/A');

    // Testar perguntas
    console.log('\n\n🎯 TESTANDO PERGUNTAS...');
    
    await testQuestion(
      token,
      'Qual é o status atual do sistema?',
      `Última leitura: ${actualData.latest ? new Date(actualData.latest.time).toLocaleString('pt-BR') : 'N/A'}`
    );

    await testQuestion(
      token,
      'Houve algum alerta registrado hoje?',
      `Alertas hoje: ${actualData.alertsToday}`
    );

    await testQuestion(
      token,
      'Qual é a temperatura atual da água de ida?',
      `Temp. ida: ${actualData.latest ? actualData.latest.temperature_ida.toFixed(1) : 'N/A'} °C`
    );

    await testQuestion(
      token,
      'O consumo aumentou ou diminuiu nesta semana?',
      `Semana: ${actualData.weekTotal.toFixed(2)} kWh, Anterior: ${actualData.prevWeekTotal.toFixed(2)} kWh, Variação: ${weekChange}%`
    );

    console.log('\n' + '═'.repeat(60));
    console.log('✅ TESTES CONCLUÍDOS!');
    console.log('\n💡 Análise:');
    console.log('- Verifique se as respostas estão coerentes com os dados reais');
    console.log('- O modelo deve interpretar corretamente cada pergunta');
    console.log('- As respostas devem ser claras e objetivas\n');

  } catch (error) {
    console.error('\n❌ Erro:', error.message);
  } finally {
    await pool.end();
  }
}

runTests();
