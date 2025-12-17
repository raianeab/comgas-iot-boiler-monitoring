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

const mqtt = require("mqtt");
const readline = require("readline");

// ============================================
// CONFIGURAÇÕES
// ============================================

const CONFIG = {
  MQTT_BROKER: process.env.MQTT_BROKER_URL || "mqtt://localhost:1883",
  DEVICE_UUID: "550e8400-e29b-41d4-a716-446655440000",

  // Parâmetros técnicos (podem ser alterados remotamente)
  efficiency: 0.85, // Eficiência do sistema (0-1)
  calorific_value: 10.0, // Valor calorífico do gás (kWh/m³)
  reading_interval: 60, // Intervalo de leitura (segundos)
  sending_interval: 5, // Intervalo de envio (segundos) - 5s para teste

  // Parâmetros de simulação física
  TEMP_IDA_BASE: 75, // Temperatura de ida base (°C)
  TEMP_IDA_VARIATION: 10, // Variação da temperatura de ida (°C)
  DELTA_T_TARGET: 15, // Delta T ideal (°C)
  FLOW_RATE_BASE: 12, // Vazão base (L/min)
  FLOW_RATE_VARIATION: 3, // Variação da vazão (L/min)

  // Densidade e calor específico da água
  WATER_DENSITY: 1.0, // kg/L
  WATER_SPECIFIC_HEAT: 4.186, // kJ/(kg·°C)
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
  // Simulação de falhas
  failureMode: null, // 'disconnect', 'intermittent', 'sensor_error', 'freeze'
  failureStartTime: null,
  reconnectAttempts: 0,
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
  // alerts: removido - alarmes são gerados no backend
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
  let demandFactor = isBusinessHours
    ? 1.0 + Math.random() * 0.3
    : 0.5 + Math.random() * 0.2;

  // SIMULAÇÃO DE ANOMALIAS (10% de chance de gerar condição anômala)
  // ✅ Mantido para testes - Backend detectará e gerará alarmes
  const shouldSimulateAnomaly = Math.random() < 0.1;
  if (shouldSimulateAnomaly && state.running) {
    const anomalyType = Math.floor(Math.random() * 4);

    switch (anomalyType) {
      case 0: // Temperatura muito alta
        demandFactor = 1.5 + Math.random() * 0.3;
        console.log(
          "🔥 [SIMULAÇÃO] Gerando anomalia: Temperatura alta (Backend detectará)"
        );
        break;
      case 1: // Delta T baixo (problema de circulação)
        CONFIG.DELTA_T_TARGET = 5 + Math.random() * 3;
        console.log(
          "❄️  [SIMULAÇÃO] Gerando anomalia: Delta T baixo (Backend detectará)"
        );
        setTimeout(() => {
          CONFIG.DELTA_T_TARGET = 15;
        }, 10000); // Restaurar após 10s
        break;
      case 2: // Vazão baixa
        demandFactor = 0.3 + Math.random() * 0.2;
        console.log(
          "💧 [SIMULAÇÃO] Gerando anomalia: Vazão baixa (Backend detectará)"
        );
        break;
      case 3: // Temperatura de retorno alta
        CONFIG.DELTA_T_TARGET = 3 + Math.random() * 2;
        console.log(
          "🌡️  [SIMULAÇÃO] Gerando anomalia: Temperatura de retorno alta (Backend detectará)"
        );
        setTimeout(() => {
          CONFIG.DELTA_T_TARGET = 15;
        }, 10000); // Restaurar após 10s
        break;
    }
  }

  // Temperatura de ida (varia com a demanda)
  const temp_ida =
    CONFIG.TEMP_IDA_BASE +
    (Math.random() - 0.5) * CONFIG.TEMP_IDA_VARIATION * demandFactor;

  // Vazão (varia com a demanda)
  const flow_rate =
    CONFIG.FLOW_RATE_BASE +
    (Math.random() - 0.5) * CONFIG.FLOW_RATE_VARIATION * demandFactor;

  // Delta T (tende ao valor ideal, mas com variações)
  const deltaT = CONFIG.DELTA_T_TARGET + (Math.random() - 0.5) * 5;
  const temp_retorno = temp_ida - deltaT;

  // Cálculo de energia térmica (baseado em física real)
  // Fórmula: P_térmica (kW) = Vazão_LPS × ΔT × c
  // onde:
  //   Vazão_LPS = vazão em litros por segundo (L/s)
  //   ΔT = diferença de temperatura (°C)
  //   c = calor específico da água = 4.184 kJ/(L·°C)
  //   1 kW = 1 kJ/s

  const flow_rate_lps = flow_rate / 60; // Converter L/min para L/s
  const thermal_power_kw = flow_rate_lps * deltaT * CONFIG.WATER_SPECIFIC_HEAT; // kW

  // Energia em kWh para o intervalo de envio (5 segundos)
  const delta_t_hours = CONFIG.sending_interval / 3600; // Converter segundos para horas
  const calculated_kwh = thermal_power_kw * delta_t_hours; // kWh

  // Cálculo do consumo estimado de gás (m³)
  // Fórmula: Volume_Gás (m³) = E_térmica (kWh) / (PC (kWh/m³) × η)
  const gas_m3 = calculated_kwh / (CONFIG.calorific_value * CONFIG.efficiency);

  return {
    temperature_ida: parseFloat(temp_ida.toFixed(2)),
    temperature_retorno: parseFloat(temp_retorno.toFixed(2)),
    flow_rate_lpm: parseFloat(flow_rate.toFixed(2)),
    calculated_kwh: parseFloat(calculated_kwh.toFixed(4)),
    gas_m3: parseFloat(gas_m3.toFixed(6)), // 6 casas decimais para precisão

    // Metadados adicionais (opcional)
    _metadata: {
      delta_t: parseFloat(deltaT.toFixed(2)),
      thermal_power_kw: parseFloat(thermal_power_kw.toFixed(2)),
      efficiency: CONFIG.efficiency,
      calorific_value: CONFIG.calorific_value,
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * ❌ DESATIVADO - Validação agora é feita no BACKEND
 *
 * O IoT envia apenas dados brutos.
 * O backend processa regras de alarme personalizáveis.
 *
 * Arquitetura moderna: Processamento centralizado no cloud/backend
 */
function validateTelemetry_DEPRECATED(data) {
  const warnings = [];
  const alerts = [];

  // ALERTA 1: Temperatura de ida muito alta
  if (data.temperature_ida > 85) {
    const severity = data.temperature_ida > 90 ? "critical" : "high";
    warnings.push(
      `⚠️  ALERTA [${severity.toUpperCase()}]: Temperatura de ida muito alta! (${
        data.temperature_ida
      }°C)`
    );
    alerts.push({
      type: "high_temperature",
      severity: severity,
      message: `Temperatura de ida muito alta: ${data.temperature_ida}°C (limite: 85°C)`,
      value: data.temperature_ida,
      threshold: 85,
      timestamp: new Date().toISOString(),
    });
  }

  // ALERTA 2: Delta T muito baixo
  const deltaT = data.temperature_ida - data.temperature_retorno;
  if (deltaT < 10) {
    const severity = deltaT < 5 ? "critical" : "medium";
    warnings.push(
      `⚠️  ALERTA [${severity.toUpperCase()}]: Delta T muito baixo! (${deltaT.toFixed(
        1
      )}°C)`
    );
    alerts.push({
      type: "low_delta_t",
      severity: severity,
      message: `Delta T muito baixo: ${deltaT.toFixed(
        1
      )}°C (mínimo: 10°C) - Verificar circulação`,
      value: deltaT,
      threshold: 10,
      timestamp: new Date().toISOString(),
    });
  }

  // ALERTA 3: Vazão muito baixa
  if (data.flow_rate_lpm < 8) {
    const severity = data.flow_rate_lpm < 5 ? "critical" : "medium";
    warnings.push(
      `⚠️  ALERTA [${severity.toUpperCase()}]: Vazão muito baixa! (${
        data.flow_rate_lpm
      } L/min)`
    );
    alerts.push({
      type: "low_flow_rate",
      severity: severity,
      message: `Vazão muito baixa: ${data.flow_rate_lpm} L/min (mínimo: 8 L/min)`,
      value: data.flow_rate_lpm,
      threshold: 8,
      timestamp: new Date().toISOString(),
    });
  }

  // ALERTA 4: Temperatura de retorno muito alta (possível problema)
  if (data.temperature_retorno > 70) {
    warnings.push(
      `⚠️  ALERTA [MEDIUM]: Temperatura de retorno elevada! (${data.temperature_retorno}°C)`
    );
    alerts.push({
      type: "high_return_temp",
      severity: "medium",
      message: `Temperatura de retorno elevada: ${data.temperature_retorno}°C (máximo recomendado: 70°C)`,
      value: data.temperature_retorno,
      threshold: 70,
      timestamp: new Date().toISOString(),
    });
  }

  // ALERTA 5: Eficiência muito baixa (calculada)
  if (data.calculated_kwh < 0.01 && data.flow_rate_lpm > 5) {
    warnings.push(
      `⚠️  ALERTA [HIGH]: Eficiência muito baixa ou sensor com problema!`
    );
    alerts.push({
      type: "low_efficiency",
      severity: "high",
      message: `Eficiência muito baixa detectada - Possível problema no sistema`,
      value: data.calculated_kwh,
      threshold: 0.01,
      timestamp: new Date().toISOString(),
    });
  }

  return { warnings, alerts };
}

// ============================================
// HANDLERS MQTT
// ============================================

client.on("connect", () => {
  console.log("\n✅ Conectado ao broker MQTT!");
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
  publishStatus("online");

  console.log("\n" + "=".repeat(60));
  console.log("🚀 SIMULADOR IoT INICIADO");
  console.log("=".repeat(60));
  showMenu();

  // Iniciar envio automático
  startSending();
});

client.on("message", (topic, message) => {
  const payload = message.toString();

  if (topic === TOPICS.config) {
    handleConfigUpdate(payload);
  } else if (topic === TOPICS.ota) {
    handleOTACommand(payload);
  }
});

client.on("error", (error) => {
  console.error("\n❌ Erro MQTT:", error.message);
  console.log("\n💡 Verifique se o Mosquitto está rodando: mosquitto -v");
  process.exit(1);
});

// ============================================
// SIMULAÇÃO DE FALHAS IoT
// ============================================

function simulateFailure(type) {
  state.failureMode = type;
  state.failureStartTime = Date.now();

  switch (type) {
    case "disconnect":
      console.log("\n🔌 [FALHA] Simulando perda de conexão...");
      client.end(true); // Desconectar forçadamente

      // Tentar reconectar após 10 segundos
      setTimeout(() => {
        console.log("🔄 Tentando reconectar...");
        state.reconnectAttempts++;
        client.reconnect();
      }, 10000);
      break;

    case "intermittent":
      console.log("\n📡 [FALHA] Simulando conexão intermitente (30s)...");
      console.log("   Mensagens serão perdidas aleatoriamente");
      setTimeout(() => {
        state.failureMode = null;
        console.log("✅ Conexão estabilizada");
      }, 30000);
      break;

    case "sensor_error":
      console.log("\n🔧 [FALHA] Simulando erro de sensor (30s)...");
      console.log("   Dados serão enviados com valores incorretos");
      setTimeout(() => {
        state.failureMode = null;
        console.log("✅ Sensor normalizado");
      }, 30000);
      break;

    case "freeze":
      console.log("\n❄️  [FALHA] Simulando travamento do dispositivo (20s)...");
      console.log("   Nenhuma mensagem será enviada");
      stopSending();
      setTimeout(() => {
        state.failureMode = null;
        console.log("🔄 Dispositivo reiniciado");
        startSending();
      }, 20000);
      break;

    case "power_loss":
      console.log("\n⚡ [FALHA] Simulando queda de energia...");
      stopSending();
      publishStatus("offline");
      client.end();

      setTimeout(() => {
        console.log("🔌 Energia restaurada, reiniciando...");
        state.failureMode = null;
        client.reconnect();
        setTimeout(() => {
          publishStatus("online");
          startSending();
        }, 2000);
      }, 15000);
      break;

    case "memory_leak":
      console.log("\n💾 [FALHA] Simulando vazamento de memória (40s)...");
      console.log("   Envio ficará progressivamente mais lento");
      let slowdownFactor = 1;
      const slowdownInterval = setInterval(() => {
        slowdownFactor += 0.5;
        CONFIG.sending_interval = CONFIG.sending_interval * slowdownFactor;
        console.log(
          `   ⏱️  Intervalo aumentado para ${Math.floor(
            CONFIG.sending_interval
          )}s`
        );
      }, 10000);

      setTimeout(() => {
        clearInterval(slowdownInterval);
        CONFIG.sending_interval = 5; // Restaurar
        state.failureMode = null;
        console.log("✅ Memória liberada, sistema normalizado");
        if (state.running) {
          stopSending();
          startSending();
        }
      }, 40000);
      break;
  }
}

function showFailuresMenu() {
  console.log("\n" + "=".repeat(60));
  console.log("💥 MENU DE FALHAS IoT - SIMULAR PROBLEMAS REAIS");
  console.log("=".repeat(60));
  console.log("Escolha o tipo de falha para simular:");
  console.log("");
  console.log("   1️⃣  Perda de Conexão (10s offline)");
  console.log("   2️⃣  Conexão Intermitente (30s com perdas)");
  console.log("   3️⃣  Erro de Sensor (30s com dados incorretos)");
  console.log("   4️⃣  Travamento do Dispositivo (20s sem envio)");
  console.log("   5️⃣  Queda de Energia (15s offline completo)");
  console.log("   6️⃣  Vazamento de Memória (40s degradação)");
  console.log("   0️⃣  Voltar ao menu principal");
  console.log("=".repeat(60));
  console.log("\nDigite o número da opção: ");

  rl.once("line", (input) => {
    const option = input.trim();

    switch (option) {
      case "1":
        simulateFailure("disconnect");
        break;
      case "2":
        simulateFailure("intermittent");
        break;
      case "3":
        simulateFailure("sensor_error");
        break;
      case "4":
        simulateFailure("freeze");
        break;
      case "5":
        simulateFailure("power_loss");
        break;
      case "6":
        simulateFailure("memory_leak");
        break;
      case "0":
        showMenu();
        break;
      default:
        console.log("❌ Opção inválida.");
        showMenu();
    }
  });
}

// ============================================
// HANDLERS DE COMANDOS
// ============================================

function handleConfigUpdate(payload) {
  try {
    const config = JSON.parse(payload);
    console.log("\n📥 CONFIGURAÇÃO REMOTA RECEBIDA:");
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
    console.log("\n✅ Configuração aplicada com sucesso!\n");

    // Confirmar recebimento
    publishStatus("config_updated");
  } catch (error) {
    console.error("❌ Erro ao processar configuração:", error.message);
  }
}

function handleOTACommand(payload) {
  try {
    const command = JSON.parse(payload);

    if (command.action === "start") {
      console.log("\n📦 ATUALIZAÇÃO OTA INICIADA...");
      state.otaInProgress = true;

      // Simular processo de OTA
      publishStatus("ota_downloading");

      setTimeout(() => {
        console.log("   ⏳ Baixando firmware... 33%");
        publishStatus("ota_downloading", { progress: 33 });
      }, 2000);

      setTimeout(() => {
        console.log("   ⏳ Baixando firmware... 66%");
        publishStatus("ota_downloading", { progress: 66 });
      }, 4000);

      setTimeout(() => {
        console.log("   ⏳ Baixando firmware... 100%");
        console.log("   🔄 Instalando firmware...");
        publishStatus("ota_installing");
      }, 6000);

      setTimeout(() => {
        console.log("   ✅ Firmware atualizado com sucesso!");
        console.log("   🔄 Reiniciando dispositivo...\n");
        publishStatus("ota_success");
        state.otaInProgress = false;
      }, 8000);
    }
  } catch (error) {
    console.error("❌ Erro ao processar OTA:", error.message);
    publishStatus("ota_failed");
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

  // Remover metadados antes de enviar (opcional)
  const { _metadata, ...telemetryData } = data;

  client.publish(TOPICS.telemetry, JSON.stringify(telemetryData), (err) => {
    if (!err) {
      state.messageCount++;

      // Log compacto - APENAS DADOS BRUTOS
      console.log(
        `📤 [${state.messageCount}] ` +
          `T_ida: ${data.temperature_ida}°C | ` +
          `T_ret: ${data.temperature_retorno}°C | ` +
          `ΔT: ${_metadata.delta_t}°C | ` +
          `Vazão: ${data.flow_rate_lpm} L/min | ` +
          `Energia: ${data.calculated_kwh} kWh | ` +
          `Gás: ${data.gas_m3} m³`
      );

      // ✅ BACKEND AGORA PROCESSA ALARMES
      // Não gera alarmes no IoT - apenas envia dados brutos
    }
  });
}

/**
 * ❌ DESATIVADO - Alarmes agora são gerados no BACKEND
 *
 * O IoT não decide o que é um alerta.
 * O backend avalia regras personalizáveis e gera alertas.
 */
function publishAlerts_DEPRECATED(alerts) {
  alerts.forEach((alert) => {
    const alertPayload = {
      device_uuid: CONFIG.DEVICE_UUID,
      ...alert,
    };

    client.publish(TOPICS.alerts, JSON.stringify(alertPayload), (err) => {
      if (!err) {
        console.log(
          `🚨 ALARME PUBLICADO: [${alert.severity.toUpperCase()}] ${alert.type}`
        );
      }
    });
  });
}

function publishStatus(status, data = {}) {
  const statusMessage = {
    status,
    timestamp: new Date().toISOString(),
    device_uuid: CONFIG.DEVICE_UUID,
    uptime: state.startTime ? Date.now() - state.startTime : 0,
    message_count: state.messageCount,
    ...data,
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

  console.log(
    `\n▶️  Iniciando envio de telemetria (intervalo: ${CONFIG.sending_interval}s)...\n`
  );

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

  console.log("\n⏸️  Envio de telemetria pausado.\n");
  publishStatus("paused");
}

// ============================================
// INTERFACE DE LINHA DE COMANDO
// ============================================

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function showMenu() {
  console.log("\n📋 COMANDOS DISPONÍVEIS:");
  console.log("   [s] Start/Stop - Iniciar/Pausar envio");
  console.log("   [c] Config - Mostrar configuração atual");
  console.log("   [e] Edit - Editar parâmetros");
  console.log("   [f] Failures - Simular falhas IoT");
  console.log("   [r] Reset - Resetar estatísticas");
  console.log("   [h] Help - Mostrar este menu");
  console.log("   [q] Quit - Sair do simulador");
  console.log("\n💡 Alarmes são processados automaticamente no BACKEND");
  console.log(
    "   Configure regras em: http://localhost:5173/gerenciar-alarmes"
  );
  console.log("\nDigite um comando: ");
}

rl.on("line", (input) => {
  const cmd = input.trim().toLowerCase();

  switch (cmd) {
    case "s":
      if (state.running) {
        stopSending();
      } else {
        startSending();
      }
      break;

    case "c":
      showConfig();
      break;

    case "e":
      editConfig();
      break;

    case "f":
      showFailuresMenu();
      break;

    case "r":
      state.messageCount = 0;
      state.startTime = Date.now();
      console.log("\n✅ Estatísticas resetadas.\n");
      break;

    case "h":
      showMenu();
      break;

    case "q":
      console.log("\n👋 Encerrando simulador...\n");
      publishStatus("offline");
      client.end();
      process.exit(0);
      break;

    default:
      console.log("❌ Comando inválido. Digite [h] para ajuda.");
  }
});

function showConfig() {
  console.log("\n" + "=".repeat(60));
  console.log("⚙️  CONFIGURAÇÃO ATUAL");
  console.log("=".repeat(60));
  console.log(`Eficiência:              ${CONFIG.efficiency}`);
  console.log(`Valor Calorífico:        ${CONFIG.calorific_value} kWh/m³`);
  console.log(`Intervalo de Leitura:    ${CONFIG.reading_interval}s`);
  console.log(`Intervalo de Envio:      ${CONFIG.sending_interval}s`);
  console.log(`\nÚltima atualização:      ${state.lastConfig || "Nunca"}`);
  console.log(`Mensagens enviadas:      ${state.messageCount}`);
  console.log(
    `Tempo de execução:       ${
      state.startTime ? Math.floor((Date.now() - state.startTime) / 1000) : 0
    }s`
  );
  console.log("=".repeat(60) + "\n");
}

function editConfig() {
  console.log("\n⚠️  Para editar configurações, use a interface web em:");
  console.log("   http://localhost:5173/configuracao");
  console.log("\nOu publique manualmente no tópico:");
  console.log(`   ${TOPICS.config}`);
  console.log("\nExemplo de payload:");
  console.log(
    JSON.stringify(
      {
        efficiency: 0.9,
        calorific_value: 10.5,
        reading_interval_sec: 30,
        sending_interval_sec: 60,
      },
      null,
      2
    )
  );
  console.log("");
}

function forceAlertsMenu() {
  console.log("\n" + "=".repeat(60));
  console.log("🚨 MENU DE ALARMES - FORÇAR CONDIÇÕES ANÔMALAS");
  console.log("=".repeat(60));
  console.log("Escolha o tipo de alarme para simular:");
  console.log("");
  console.log("   1️⃣  Temperatura Alta (> 85°C)");
  console.log("   2️⃣  Delta T Baixo (< 10°C)");
  console.log("   3️⃣  Vazão Baixa (< 8 L/min)");
  console.log("   4️⃣  Temperatura de Retorno Alta (> 70°C)");
  console.log("   5️⃣  Múltiplos Alarmes Simultâneos");
  console.log("   6️⃣  Alarme Crítico (Temperatura > 90°C)");
  console.log("   0️⃣  Voltar ao menu principal");
  console.log("=".repeat(60));
  console.log("\nDigite o número da opção: ");

  // Aguardar próxima entrada
  rl.once("line", (input) => {
    const option = input.trim();

    switch (option) {
      case "1":
        forceAlert("high_temperature");
        break;
      case "2":
        forceAlert("low_delta_t");
        break;
      case "3":
        forceAlert("low_flow_rate");
        break;
      case "4":
        forceAlert("high_return_temp");
        break;
      case "5":
        forceAlert("multiple");
        break;
      case "6":
        forceAlert("critical_temperature");
        break;
      case "0":
        showMenu();
        break;
      default:
        console.log("❌ Opção inválida.");
        showMenu();
    }
  });
}

function forceAlert(type) {
  console.log(`\n🚨 Forçando alarme: ${type}...\n`);

  const oldDeltaT = CONFIG.DELTA_T_TARGET;
  const oldFlowBase = CONFIG.FLOW_RATE_BASE;
  const oldTempBase = CONFIG.TEMP_IDA_BASE;

  switch (type) {
    case "high_temperature":
      CONFIG.TEMP_IDA_BASE = 88;
      console.log("🔥 Temperatura de ida aumentada para ~88°C por 30 segundos");
      setTimeout(() => {
        CONFIG.TEMP_IDA_BASE = oldTempBase;
        console.log("✅ Temperatura normalizada");
      }, 30000);
      break;

    case "low_delta_t":
      CONFIG.DELTA_T_TARGET = 6;
      console.log("❄️  Delta T reduzido para ~6°C por 30 segundos");
      setTimeout(() => {
        CONFIG.DELTA_T_TARGET = oldDeltaT;
        console.log("✅ Delta T normalizado");
      }, 30000);
      break;

    case "low_flow_rate":
      CONFIG.FLOW_RATE_BASE = 6;
      console.log("💧 Vazão reduzida para ~6 L/min por 30 segundos");
      setTimeout(() => {
        CONFIG.FLOW_RATE_BASE = oldFlowBase;
        console.log("✅ Vazão normalizada");
      }, 30000);
      break;

    case "high_return_temp":
      CONFIG.DELTA_T_TARGET = 4;
      CONFIG.TEMP_IDA_BASE = 76;
      console.log(
        "🌡️  Temperatura de retorno aumentada (Delta T baixo) por 30 segundos"
      );
      setTimeout(() => {
        CONFIG.DELTA_T_TARGET = oldDeltaT;
        CONFIG.TEMP_IDA_BASE = oldTempBase;
        console.log("✅ Temperaturas normalizadas");
      }, 30000);
      break;

    case "multiple":
      CONFIG.TEMP_IDA_BASE = 87;
      CONFIG.DELTA_T_TARGET = 7;
      CONFIG.FLOW_RATE_BASE = 7;
      console.log(
        "⚠️  MÚLTIPLOS ALARMES: Temp alta + Delta T baixo + Vazão baixa por 30 segundos"
      );
      setTimeout(() => {
        CONFIG.TEMP_IDA_BASE = oldTempBase;
        CONFIG.DELTA_T_TARGET = oldDeltaT;
        CONFIG.FLOW_RATE_BASE = oldFlowBase;
        console.log("✅ Todos os parâmetros normalizados");
      }, 30000);
      break;

    case "critical_temperature":
      CONFIG.TEMP_IDA_BASE = 92;
      console.log(
        "🔥🔥 ALARME CRÍTICO: Temperatura de ida aumentada para ~92°C por 30 segundos"
      );
      setTimeout(() => {
        CONFIG.TEMP_IDA_BASE = oldTempBase;
        console.log("✅ Temperatura normalizada");
      }, 30000);
      break;
  }

  console.log(
    "💡 Os alarmes serão gerados automaticamente nas próximas leituras."
  );
  console.log("📊 Observe os logs e a interface web para ver os alarmes.\n");
}

// ============================================
// TRATAMENTO DE SINAIS
// ============================================

process.on("SIGINT", () => {
  console.log("\n\n⏹️  Parando simulador...");
  console.log(`📊 Total de mensagens enviadas: ${state.messageCount}`);
  publishStatus("offline");
  client.end();
  process.exit(0);
});

// ============================================
// INICIALIZAÇÃO
// ============================================

console.log("\n" + "=".repeat(60));
console.log("🌡️  SIMULADOR IoT THERMOFLOW");
console.log("=".repeat(60));
console.log("Versão: 2.0.0");
console.log("Autor: ThermoFlow Team");
console.log("=".repeat(60) + "\n");
