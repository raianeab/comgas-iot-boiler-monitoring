#!/usr/bin/env node
/**
 * Simulador IoT MQTT Avançado - ThermoFlow
 * 
 * Simula um dispositivo IoT real que:
 * - Envia telemetria realista baseada em física
 * - Escuta comandos de configuração remota
 * - Responde a comandos OTA
 * - Gera dados coerentes com as leis da termodinâmica
 * 
 * Execute: node mqtt-simulator.js
 */

const mqtt = require('mqtt');
const readline = require('readline');

// ============================================
// CONFIGURAÇÕES
// ============================================

const CONFIG = {
  MQTT_BROKER: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
  DEVICE_UUID: '550e8400-e29b-41d4-a716-446655440000',
  
  // Parâmetros técnicos (podem ser alterados remotamente)
  efficiency: 0.85,              // Eficiência do sistema (0-1)
  calorific_value: 10.0,         // Valor calorífico do gás (kWh/m³)
  reading_interval: 60,          // Intervalo de leitura (segundos)
  sending_interval: 5,           // Intervalo de envio (segundos) - 5s para teste
  
  // Parâmetros de simulação física
  TEMP_IDA_BASE: 75,            // Temperatura de ida base (°C)
  TEMP_IDA_VARIATION: 10,       // Variação da temperatura de ida (°C)
  DELTA_T_TARGET: 15,           // Delta T ideal (°C)
  FLOW_RATE_BASE: 12,           // Vazão base (L/min)
  FLOW_RATE_VARIATION: 3,       // Variação da vazão (L/min)
  
  // Densidade e calor específico da água
  WATER_DENSITY: 1.0,           // kg/L
  WATER_SPECIFIC_HEAT: 4.186,   // kJ/(kg·°C)
};

// ============================================
// ESTADO DO SIMULADOR
// ============================================

let state = {
  running: false,
  messageCount: 0,
  startTime: null,
  lastConfig: null,
  otaInProgress: false,
};

// ============================================
// CLIENTE MQTT
// ============================================

const client = mqtt.connect(CONFIG.MQTT_BROKER);

const TOPICS = {
  telemetry: `comgas/prototype/${CONFIG.DEVICE_UUID}/telemetry`,
  config: `comgas/prototype/${CONFIG.DEVICE_UUID}/config`,
  ota: `comgas/prototype/${CONFIG.DEVICE_UUID}/ota`,
  status: `comgas/prototype/${CONFIG.DEVICE_UUID}/status`,
};

// ============================================
// FUNÇÕES DE SIMULAÇÃO FÍSICA
// ============================================

/**
 * Gera dados de telemetria realistas baseados em física
 */
function generateRealisticTelemetry() {
  // Simular variações naturais ao longo do tempo
  const timeOfDay = new Date().getHours();
  const isBusinessHours = timeOfDay >= 8 && timeOfDay <= 18;
  
  // Demanda varia com horário (maior durante horário comercial)
  const demandFactor = isBusinessHours ? 1.0 + Math.random() * 0.3 : 0.5 + Math.random() * 0.2;
  
  // Temperatura de ida (varia com a demanda)
  const temp_ida = CONFIG.TEMP_IDA_BASE + 
                   (Math.random() - 0.5) * CONFIG.TEMP_IDA_VARIATION * demandFactor;
  
  // Vazão (varia com a demanda)
  const flow_rate = CONFIG.FLOW_RATE_BASE + 
                    (Math.random() - 0.5) * CONFIG.FLOW_RATE_VARIATION * demandFactor;
  
  // Delta T (tende ao valor ideal, mas com variações)
  const deltaT = CONFIG.DELTA_T_TARGET + (Math.random() - 0.5) * 5;
  const temp_retorno = temp_ida - deltaT;
  
  // Cálculo de energia térmica (baseado em física real)
  // Q = m * c * ΔT
  // onde:
  //   m = vazão * densidade * tempo (kg)
  //   c = calor específico da água (kJ/(kg·°C))
  //   ΔT = diferença de temperatura (°C)
  
  const mass_flow = flow_rate * CONFIG.WATER_DENSITY; // kg/min
  const thermal_power = mass_flow * CONFIG.WATER_SPECIFIC_HEAT * deltaT; // kJ/min
  const thermal_power_kw = thermal_power / 60; // kW
  const energy_kwh = thermal_power_kw / 60; // kWh (para 1 minuto)
  
  // Aplicar eficiência do sistema
  const calculated_kwh = energy_kwh * CONFIG.efficiency;
  
  return {
    temperature_ida: parseFloat(temp_ida.toFixed(2)),
    temperature_retorno: parseFloat(temp_retorno.toFixed(2)),
    flow_rate_lpm: parseFloat(flow_rate.toFixed(2)),
    calculated_kwh: parseFloat(calculated_kwh.toFixed(4)),
    
    // Metadados adicionais (opcional)
    _metadata: {
      delta_t: parseFloat(deltaT.toFixed(2)),
      thermal_power_kw: parseFloat(thermal_power_kw.toFixed(2)),
      efficiency: CONFIG.efficiency,
      timestamp: new Date().toISOString(),
    }
  };
}

/**
 * Valida se os dados estão dentro de limites aceitáveis
 */
function validateTelemetry(data) {
  const warnings = [];
  
  if (data.temperature_ida > 90) {
    warnings.push('⚠️  ALERTA: Temperatura de ida muito alta!');
  }
  
  if (data.temperature_ida - data.temperature_retorno < 8) {
    warnings.push('⚠️  ALERTA: Delta T muito baixo - verificar circulação!');
  }
  
  if (data.flow_rate_lpm < 8) {
    warnings.push('⚠️  ALERTA: Vazão muito baixa!');
  }
  
  return warnings;
}

// ============================================
// HANDLERS MQTT
// ============================================

client.on('connect', () => {
  console.log('\n✅ Conectado ao broker MQTT!');
  console.log(`📡 Broker: ${CONFIG.MQTT_BROKER}`);
  console.log(`🆔 Device UUID: ${CONFIG.DEVICE_UUID}\n`);
  
  // Assinar tópicos de comando
  client.subscribe(TOPICS.config, (err) => {
    if (!err) {
      console.log(`📥 Inscrito em: ${TOPICS.config}`);
    }
  });
  
  client.subscribe(TOPICS.ota, (err) => {
    if (!err) {
      console.log(`📥 Inscrito em: ${TOPICS.ota}`);
    }
  });
  
  // Publicar status inicial
  publishStatus('online');
  
  console.log('\n' + '='.repeat(60));
  console.log('🚀 SIMULADOR IoT INICIADO');
  console.log('='.repeat(60));
  showMenu();
  
  // Iniciar envio automático
  startSending();
});

client.on('message', (topic, message) => {
  const payload = message.toString();
  
  if (topic === TOPICS.config) {
    handleConfigUpdate(payload);
  } else if (topic === TOPICS.ota) {
    handleOTACommand(payload);
  }
});

client.on('error', (error) => {
  console.error('\n❌ Erro MQTT:', error.message);
  console.log('\n💡 Verifique se o Mosquitto está rodando: mosquitto -v');
  process.exit(1);
});

// ============================================
// HANDLERS DE COMANDOS
// ============================================

function handleConfigUpdate(payload) {
  try {
    const config = JSON.parse(payload);
    console.log('\n📥 CONFIGURAÇÃO REMOTA RECEBIDA:');
    console.log(JSON.stringify(config, null, 2));
    
    // Atualizar configurações
    if (config.efficiency !== undefined) {
      CONFIG.efficiency = config.efficiency;
      console.log(`   ✓ Eficiência: ${config.efficiency}`);
    }
    if (config.calorific_value !== undefined) {
      CONFIG.calorific_value = config.calorific_value;
      console.log(`   ✓ Valor Calorífico: ${config.calorific_value} kWh/m³`);
    }
    if (config.reading_interval_sec !== undefined) {
      CONFIG.reading_interval = config.reading_interval_sec;
      console.log(`   ✓ Intervalo de Leitura: ${config.reading_interval_sec}s`);
    }
    if (config.sending_interval_sec !== undefined) {
      CONFIG.sending_interval = config.sending_interval_sec;
      console.log(`   ✓ Intervalo de Envio: ${config.sending_interval_sec}s`);
      
      // Reiniciar envio com novo intervalo
      if (state.running) {
        stopSending();
        startSending();
      }
    }
    
    state.lastConfig = new Date();
    console.log('\n✅ Configuração aplicada com sucesso!\n');
    
    // Confirmar recebimento
    publishStatus('config_updated');
    
  } catch (error) {
    console.error('❌ Erro ao processar configuração:', error.message);
  }
}

function handleOTACommand(payload) {
  try {
    const command = JSON.parse(payload);
    
    if (command.action === 'start') {
      console.log('\n📦 ATUALIZAÇÃO OTA INICIADA...');
      state.otaInProgress = true;
      
      // Simular processo de OTA
      publishStatus('ota_downloading');
      
      setTimeout(() => {
        console.log('   ⏳ Baixando firmware... 33%');
        publishStatus('ota_downloading', { progress: 33 });
      }, 2000);
      
      setTimeout(() => {
        console.log('   ⏳ Baixando firmware... 66%');
        publishStatus('ota_downloading', { progress: 66 });
      }, 4000);
      
      setTimeout(() => {
        console.log('   ⏳ Baixando firmware... 100%');
        console.log('   🔄 Instalando firmware...');
        publishStatus('ota_installing');
      }, 6000);
      
      setTimeout(() => {
        console.log('   ✅ Firmware atualizado com sucesso!');
        console.log('   🔄 Reiniciando dispositivo...\n');
        publishStatus('ota_success');
        state.otaInProgress = false;
      }, 8000);
    }
  } catch (error) {
    console.error('❌ Erro ao processar OTA:', error.message);
    publishStatus('ota_failed');
    state.otaInProgress = false;
  }
}

// ============================================
// FUNÇÕES DE PUBLICAÇÃO
// ============================================

function publishTelemetry() {
  if (state.otaInProgress) {
    return; // Não enviar telemetria durante OTA
  }
  
  const data = generateRealisticTelemetry();
  const warnings = validateTelemetry(data);
  
  // Remover metadados antes de enviar (opcional)
  const { _metadata, ...telemetryData } = data;
  
  client.publish(TOPICS.telemetry, JSON.stringify(telemetryData), (err) => {
    if (!err) {
      state.messageCount++;
      
      // Log compacto
      console.log(`📤 [${state.messageCount}] ` +
                  `T_ida: ${data.temperature_ida}°C | ` +
                  `T_ret: ${data.temperature_retorno}°C | ` +
                  `ΔT: ${_metadata.delta_t}°C | ` +
                  `Vazão: ${data.flow_rate_lpm} L/min | ` +
                  `Energia: ${data.calculated_kwh} kWh`);
      
      // Mostrar alertas se houver
      warnings.forEach(w => console.log(w));
    }
  });
}

function publishStatus(status, data = {}) {
  const statusMessage = {
    status,
    timestamp: new Date().toISOString(),
    device_uuid: CONFIG.DEVICE_UUID,
    uptime: state.startTime ? Date.now() - state.startTime : 0,
    message_count: state.messageCount,
    ...data
  };
  
  client.publish(TOPICS.status, JSON.stringify(statusMessage));
}

// ============================================
// CONTROLE DE ENVIO
// ============================================

let sendInterval = null;

function startSending() {
  if (state.running) return;
  
  state.running = true;
  state.startTime = Date.now();
  
  console.log(`\n▶️  Iniciando envio de telemetria (intervalo: ${CONFIG.sending_interval}s)...\n`);
  
  // Enviar imediatamente
  publishTelemetry();
  
  // Configurar intervalo
  sendInterval = setInterval(() => {
    publishTelemetry();
  }, CONFIG.sending_interval * 1000);
}

function stopSending() {
  if (!state.running) return;
  
  state.running = false;
  
  if (sendInterval) {
    clearInterval(sendInterval);
    sendInterval = null;
  }
  
  console.log('\n⏸️  Envio de telemetria pausado.\n');
  publishStatus('paused');
}

// ============================================
// INTERFACE DE LINHA DE COMANDO
// ============================================

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function showMenu() {
  console.log('\n📋 COMANDOS DISPONÍVEIS:');
  console.log('   [s] Start/Stop - Iniciar/Pausar envio');
  console.log('   [c] Config - Mostrar configuração atual');
  console.log('   [e] Edit - Editar parâmetros');
  console.log('   [r] Reset - Resetar estatísticas');
  console.log('   [h] Help - Mostrar este menu');
  console.log('   [q] Quit - Sair do simulador');
  console.log('\nDigite um comando: ');
}

rl.on('line', (input) => {
  const cmd = input.trim().toLowerCase();
  
  switch (cmd) {
    case 's':
      if (state.running) {
        stopSending();
      } else {
        startSending();
      }
      break;
      
    case 'c':
      showConfig();
      break;
      
    case 'e':
      editConfig();
      break;
      
    case 'r':
      state.messageCount = 0;
      state.startTime = Date.now();
      console.log('\n✅ Estatísticas resetadas.\n');
      break;
      
    case 'h':
      showMenu();
      break;
      
    case 'q':
      console.log('\n👋 Encerrando simulador...\n');
      publishStatus('offline');
      client.end();
      process.exit(0);
      break;
      
    default:
      console.log('❌ Comando inválido. Digite [h] para ajuda.');
  }
});

function showConfig() {
  console.log('\n' + '='.repeat(60));
  console.log('⚙️  CONFIGURAÇÃO ATUAL');
  console.log('='.repeat(60));
  console.log(`Eficiência:              ${CONFIG.efficiency}`);
  console.log(`Valor Calorífico:        ${CONFIG.calorific_value} kWh/m³`);
  console.log(`Intervalo de Leitura:    ${CONFIG.reading_interval}s`);
  console.log(`Intervalo de Envio:      ${CONFIG.sending_interval}s`);
  console.log(`\nÚltima atualização:      ${state.lastConfig || 'Nunca'}`);
  console.log(`Mensagens enviadas:      ${state.messageCount}`);
  console.log(`Tempo de execução:       ${state.startTime ? Math.floor((Date.now() - state.startTime) / 1000) : 0}s`);
  console.log('='.repeat(60) + '\n');
}

function editConfig() {
  console.log('\n⚠️  Para editar configurações, use a interface web em:');
  console.log('   http://localhost:5173/configuracao');
  console.log('\nOu publique manualmente no tópico:');
  console.log(`   ${TOPICS.config}`);
  console.log('\nExemplo de payload:');
  console.log(JSON.stringify({
    efficiency: 0.90,
    calorific_value: 10.5,
    reading_interval_sec: 30,
    sending_interval_sec: 60
  }, null, 2));
  console.log('');
}

// ============================================
// TRATAMENTO DE SINAIS
// ============================================

process.on('SIGINT', () => {
  console.log('\n\n⏹️  Parando simulador...');
  console.log(`📊 Total de mensagens enviadas: ${state.messageCount}`);
  publishStatus('offline');
  client.end();
  process.exit(0);
});

// ============================================
// INICIALIZAÇÃO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('🌡️  SIMULADOR IoT THERMOFLOW');
console.log('='.repeat(60));
console.log('Versão: 2.0.0');
console.log('Autor: ThermoFlow Team');
console.log('='.repeat(60) + '\n');
