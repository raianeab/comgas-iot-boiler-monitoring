/**
 * 🌤️ TESTE SIMPLES - CLIMA
 */

const axios = require('axios');

const API_URL = 'http://localhost:3000';

async function test() {
  try {
    // 1. Login
    console.log('🔐 Login...');
    const loginResp = await axios.post(`${API_URL}/auth/login`, {
      email: 'engenheiro@comgas.com',
      password: 'senha123'
    });
    const token = loginResp.data.token;
    console.log('✅ Login OK\n');

    // 2. Atualizar CEP
    console.log('📍 Atualizando CEP...');
    const cepResp = await axios.put(
      `${API_URL}/api/devices/10/location`,
      { cep: '01310-100' },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ CEP atualizado');
    console.log('📊 Resposta:', JSON.stringify(cepResp.data, null, 2));
    console.log('');

    // 3. Buscar clima
    console.log('🌤️ Buscando clima...');
    const weatherResp = await axios.get(
      `${API_URL}/api/devices/10/weather`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ Clima obtido');
    console.log('📊 Temperatura:', weatherResp.data.current.temperature + '°C');
    console.log('📊 Umidade:', weatherResp.data.current.humidity + '%');
    console.log('📊 Descrição:', weatherResp.data.current.description);
    console.log('');

    // 4. Perguntar ao chatbot
    console.log('🤖 Perguntando ao chatbot...');
    const chatResp = await axios.post(
      `${API_URL}/api/chatbot/message`,
      { message: 'Como está o clima hoje?' },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ Resposta do chatbot:');
    console.log(chatResp.data.response || chatResp.data.answer || chatResp.data.message || JSON.stringify(chatResp.data));
    console.log('');

    console.log('🎉 TODOS OS TESTES PASSARAM!');
  } catch (error) {
    console.error('❌ Erro:', error.response?.data || error.message);
    console.error('Stack:', error.stack);
  }
}

test();
