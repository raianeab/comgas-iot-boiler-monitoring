import mqtt, { MqttClient } from 'mqtt';
import dotenv from 'dotenv';
import { saveTelemetryData, saveAlert, updateDeviceHeartbeat } from './databaseService';
import { evaluateAlertRules } from './alertEvaluationService';
import pool from '../config/supabaseClient';

dotenv.config();

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
const TELEMETRY_TOPIC = 'comgas/prototype/+/telemetry';
// ALERTS_TOPIC removido - alarmes são gerados internamente pelo backend

let client: MqttClient;

// Timeout para considerar dispositivo offline (em segundos)
const DEVICE_TIMEOUT = 15; // 3x o intervalo de envio (5s)

export const startMqttClient = (): void => {
  client = mqtt.connect(MQTT_BROKER_URL);

  client.on('connect', () => {
    console.log(`Conectado ao broker MQTT: ${MQTT_BROKER_URL}`);
    
    // Assinar tópico de telemetria
    client.subscribe(TELEMETRY_TOPIC, (err) => {
      if (err) {
        console.error('Erro ao assinar tópico de telemetria:', err);
      } else {
        console.log(`✅ Assinado no tópico: ${TELEMETRY_TOPIC}`);
        console.log('📊 IoT envia dados brutos → Backend processa alarmes');
      }
    });
  });

  client.on('error', (error) => {
    console.error('Erro na conexão MQTT:', error);
  });

  client.on('close', () => {
    console.log('Conexão MQTT fechada');
  });

  client.on('message', async (topic, message) => {
    try {
      // Extrair device_uuid do tópico: comgas/prototype/{device_uuid}/{type}
      const topicParts = topic.split('/');
      if (topicParts.length !== 4) {
        console.error('Formato de tópico inválido:', topic);
        return;
      }

      const device_uuid = topicParts[2];
      const messageType = topicParts[3]; // 'telemetry'
      const payload = message.toString();
      
      // Parsear payload JSON
      const parsedData = JSON.parse(payload);

      if (messageType === 'telemetry') {
        console.log(`📊 Telemetria recebida do dispositivo ${device_uuid}`);
        
        // Atualizar heartbeat do dispositivo (última vez que enviou dados)
        await updateDeviceHeartbeat(device_uuid);
        
        // Salvar telemetria no banco de dados
        const success = await saveTelemetryData(device_uuid, parsedData);
        
        if (success) {
          console.log(`✅ Telemetria processada com sucesso para ${device_uuid}`);
          
          // Buscar device_id para avaliar regras
          try {
            const deviceResult = await pool.query(
              'SELECT id FROM devices WHERE device_uuid = $1',
              [device_uuid]
            );
            
            if (deviceResult.rows.length > 0) {
              const deviceId = deviceResult.rows[0].id;
              
              // Avaliar regras de alarme personalizadas
              await evaluateAlertRules(deviceId, parsedData);
            }
          } catch (error) {
            console.error('Erro ao avaliar regras de alarme:', error);
          }
        } else {
          console.error(`❌ Falha ao processar telemetria para ${device_uuid}`);
        }
      }
      // Removido: messageType === 'alerts'
      // Alarmes agora são gerados internamente pelo backend após avaliar regras
    } catch (error) {
      console.error('Erro ao processar mensagem MQTT:', error);
    }
  });
};

export const getMqttClient = (): MqttClient => {
  return client;
};
