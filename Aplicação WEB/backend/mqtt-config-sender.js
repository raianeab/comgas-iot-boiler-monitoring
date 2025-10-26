#!/usr/bin/env node
/**
 * Envia configurações para o dispositivo IoT via MQTT
 * Simula a funcionalidade de configuração remota da interface web
 * 
 * Execute: node mqtt-config-sender.js
 */

const mqtt = require('mqtt');
const readline = require('readline');

const MQTT_BROKER = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
const DEVICE_UUID = '550e8400-e29b-41d4-a716-446655440000';
const CONFIG_TOPIC = `comgas/prototype/${DEVICE_UUID}/config`;

const client = mqtt.connect(MQTT_BROKER);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

client.on('connect', () => {
  console.log('\n✅ Conectado ao broker MQTT!');
  console.log(`📡 Broker: ${MQTT_BROKER}`);
  console.log(`📍 Tópico: ${CONFIG_TOPIC}\n`);
  
  showMenu();
});

client.on('error', (error) => {
  console.error('❌ Erro MQTT:', error.message);
  process.exit(1);
});

function showMenu() {
  console.log('='.repeat(60));
  console.log('⚙️  CONFIGURADOR REMOTO IoT');
  console.log('='.repeat(60));
  console.log('\nEscolha uma opção:');
  console.log('  [1] Configuração Padrão (Eficiência: 0.85, Valor Calorífico: 10.0)');
  console.log('  [2] Alta Eficiência (Eficiência: 0.95, Valor Calorífico: 10.5)');
  console.log('  [3] Baixa Eficiência (Eficiência: 0.70, Valor Calorífico: 9.5)');
  console.log('  [4] Intervalo Rápido (Leitura: 30s, Envio: 60s)');
  console.log('  [5] Intervalo Lento (Leitura: 120s, Envio: 300s)');
  console.log('  [6] Configuração Personalizada');
  console.log('  [7] Iniciar OTA');
  console.log('  [q] Sair');
  console.log('='.repeat(60));
  console.log('\nDigite sua escolha: ');
}

function sendConfig(config) {
  const payload = JSON.stringify(config);
  
  console.log('\n📤 Enviando configuração:');
  console.log(JSON.stringify(config, null, 2));
  
  client.publish(CONFIG_TOPIC, payload, (err) => {
    if (err) {
      console.error('❌ Erro ao enviar:', err);
    } else {
      console.log('\n✅ Configuração enviada com sucesso!');
      console.log('⏳ Aguarde o dispositivo processar...\n');
    }
    
    setTimeout(() => {
      showMenu();
    }, 2000);
  });
}

function sendOTA() {
  const OTA_TOPIC = `comgas/prototype/${DEVICE_UUID}/ota`;
  const payload = JSON.stringify({ action: 'start', version: '2.0.0' });
  
  console.log('\n📦 Iniciando atualização OTA...');
  
  client.publish(OTA_TOPIC, payload, (err) => {
    if (err) {
      console.error('❌ Erro ao enviar:', err);
    } else {
      console.log('✅ Comando OTA enviado!');
      console.log('⏳ Acompanhe o progresso no simulador...\n');
    }
    
    setTimeout(() => {
      showMenu();
    }, 2000);
  });
}

function customConfig() {
  console.log('\n📝 Configuração Personalizada\n');
  
  rl.question('Eficiência (0-1, ex: 0.85): ', (efficiency) => {
    rl.question('Valor Calorífico (kWh/m³, ex: 10.0): ', (calorific) => {
      rl.question('Intervalo de Leitura (segundos, ex: 60): ', (reading) => {
        rl.question('Intervalo de Envio (segundos, ex: 300): ', (sending) => {
          
          const config = {
            efficiency: parseFloat(efficiency),
            calorific_value: parseFloat(calorific),
            reading_interval_sec: parseInt(reading),
            sending_interval_sec: parseInt(sending)
          };
          
          sendConfig(config);
        });
      });
    });
  });
}

rl.on('line', (input) => {
  const choice = input.trim();
  
  switch (choice) {
    case '1':
      sendConfig({
        efficiency: 0.85,
        calorific_value: 10.0,
        reading_interval_sec: 60,
        sending_interval_sec: 300
      });
      break;
      
    case '2':
      sendConfig({
        efficiency: 0.95,
        calorific_value: 10.5,
        reading_interval_sec: 60,
        sending_interval_sec: 300
      });
      break;
      
    case '3':
      sendConfig({
        efficiency: 0.70,
        calorific_value: 9.5,
        reading_interval_sec: 60,
        sending_interval_sec: 300
      });
      break;
      
    case '4':
      sendConfig({
        efficiency: 0.85,
        calorific_value: 10.0,
        reading_interval_sec: 30,
        sending_interval_sec: 60
      });
      break;
      
    case '5':
      sendConfig({
        efficiency: 0.85,
        calorific_value: 10.0,
        reading_interval_sec: 120,
        sending_interval_sec: 300
      });
      break;
      
    case '6':
      customConfig();
      break;
      
    case '7':
      sendOTA();
      break;
      
    case 'q':
      console.log('\n👋 Saindo...\n');
      client.end();
      process.exit(0);
      break;
      
    default:
      console.log('❌ Opção inválida!');
      showMenu();
  }
});

process.on('SIGINT', () => {
  console.log('\n\n👋 Saindo...\n');
  client.end();
  process.exit(0);
});
