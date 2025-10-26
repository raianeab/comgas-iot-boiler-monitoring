// Script para enviar dados fictícios via MQTT
// Execute: node mqtt-test-sender.js

const mqtt = require('mqtt');

// Configurações
const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
const DEVICE_UUID = '550e8400-e29b-41d4-a716-446655440000';
const TOPIC = `comgas/prototype/${DEVICE_UUID}/telemetry`;
const INTERVAL = 5000; // Enviar a cada 5 segundos

console.log('🚀 Iniciando teste de envio MQTT...\n');
console.log(`📡 Broker: ${MQTT_BROKER_URL}`);
console.log(`📍 Tópico: ${TOPIC}`);
console.log(`⏱️  Intervalo: ${INTERVAL}ms (${INTERVAL/1000}s)\n`);

// Conectar ao broker MQTT
const client = mqtt.connect(MQTT_BROKER_URL);

let messageCount = 0;

client.on('connect', () => {
  console.log('✅ Conectado ao broker MQTT!\n');
  console.log('📊 Enviando dados fictícios...\n');
  
  // Enviar dados a cada X segundos
  setInterval(() => {
    messageCount++;
    
    // Gerar dados fictícios realistas
    const data = {
      temperature_ida: 70 + Math.random() * 15,        // 70-85°C
      temperature_retorno: 55 + Math.random() * 15,    // 55-70°C
      flow_rate_lpm: 10 + Math.random() * 5,           // 10-15 L/min
      calculated_kwh: 1.5 + Math.random() * 2          // 1.5-3.5 kWh
    };

    const payload = JSON.stringify(data);
    
    // Publicar no tópico
    client.publish(TOPIC, payload, (err) => {
      if (err) {
        console.error('❌ Erro ao publicar:', err);
      } else {
        console.log(`📤 Mensagem ${messageCount} enviada:`);
        console.log(`   Temp Ida: ${data.temperature_ida.toFixed(2)}°C`);
        console.log(`   Temp Retorno: ${data.temperature_retorno.toFixed(2)}°C`);
        console.log(`   Vazão: ${data.flow_rate_lpm.toFixed(2)} L/min`);
        console.log(`   Energia: ${data.calculated_kwh.toFixed(2)} kWh`);
        console.log('');
      }
    });
  }, INTERVAL);
});

client.on('error', (error) => {
  console.error('❌ Erro na conexão MQTT:', error.message);
  console.log('\n💡 Dicas:');
  console.log('   1. Verifique se o Mosquitto está rodando');
  console.log('   2. Execute: mosquitto -v');
  console.log('   3. Ou instale: sudo apt-get install mosquitto');
  process.exit(1);
});

client.on('close', () => {
  console.log('🔌 Conexão MQTT fechada');
});

// Ctrl+C para parar
process.on('SIGINT', () => {
  console.log('\n\n⏹️  Parando envio de dados...');
  console.log(`📊 Total de mensagens enviadas: ${messageCount}`);
  client.end();
  process.exit(0);
});
