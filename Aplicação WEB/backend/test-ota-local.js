/**
 * Teste OTA direto com URL do GitHub
 * 
 * Este script envia um comando OTA para o ESP32
 * usando uma URL pública de firmware hospedado no GitHub.
 */

const axios = require('axios');

const BACKEND_URL = 'http://localhost:3000';
const DEVICE_UUID = '550e8400-e29b-41d4-a716-446655440000';

// URL direta do firmware hospedado no GitHub
const FIRMWARE_URL = 'https://github.com/grupo4modulo4inteli-lab/esp32-firmwares/releases/download/vtestefodase/firmware-1762399519026.bin';

console.log('\n========================================');
console.log('🧪 TESTE OTA - URL DIRETA (GITHUB)');
console.log('========================================');
console.log(`Backend: ${BACKEND_URL}`);
console.log(`Device: ${DEVICE_UUID}`);
console.log(`Firmware URL: ${FIRMWARE_URL}`);
console.log('========================================\n');

async function testOTADirect() {
  try {
    console.log('📤 Enviando comando OTA para o dispositivo...\n');

    const deployPayload = {
      deviceUuid: DEVICE_UUID,
      firmwareUrl: FIRMWARE_URL,
      version: 'github-test'
    };

    const response = await axios.post(`${BACKEND_URL}/api/ota/deploy`, deployPayload);

    console.log('✅ Comando OTA enviado com sucesso!');
    console.log('----------------------------------------');
    console.log('Resposta do servidor:\n');
    console.log(JSON.stringify(response.data, null, 2));
    console.log('========================================\n');

    console.log('📺 MONITOR SERIAL DO ESP32:');
    console.log('   - "📥 CALLBACK MQTT CHAMADO!"');
    console.log('   - "🔄 INICIANDO ATUALIZAÇÃO OTA"');
    console.log('   - Download e progresso (0% a 100%)');
    console.log('   - "✅ ATUALIZAÇÃO OTA CONCLUÍDA!"');
    console.log('   - ESP32 reinicia automaticamente\n');

  } catch (error) {
    console.error('\n❌ ERRO:', error.message);

    if (error.response) {
      console.error('Resposta do servidor:');
      console.error(JSON.stringify(error.response.data, null, 2));
    }

    if (error.code === 'ECONNREFUSED') {
      console.error('\n⚠️  Backend não está rodando!');
      console.error('Execute: npm run dev');
    }
  }
}

// Executar o teste OTA direto
testOTADirect();
