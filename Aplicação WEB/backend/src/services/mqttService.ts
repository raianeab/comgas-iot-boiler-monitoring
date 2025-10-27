import mqtt, { MqttClient } from 'mqtt';
import dotenv from 'dotenv';
import { saveTelemetryData, saveAlert, updateDeviceHeartbeat } from './databaseService';

dotenv.config();

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
const TELEMETRY_TOPIC = 'comgas/prototype/+/telemetry';
const ALERTS_TOPIC = 'comgas/prototype/+/alerts';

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
        console.log(`Assinado no tópico: ${TELEMETRY_TOPIC}`);
      }
    });
    
    // Assinar tópico de alarmes
    client.subscribe(ALERTS_TOPIC, (err) => {
      if (err) {
        console.error('Erro ao assinar tópico de alarmes:', err);
      } else {
        console.log(`Assinado no tópico: ${ALERTS_TOPIC}`);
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
      const messageType = topicParts[3]; // 'telemetry' ou 'alerts'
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
        } else {
          console.error(`❌ Falha ao processar telemetria para ${device_uuid}`);
        }
      } else if (messageType === 'alerts') {
        console.log(`🚨 ALARME recebido do dispositivo ${device_uuid}: [${parsedData.severity?.toUpperCase()}] ${parsedData.type}`);
        
        // Salvar alarme no banco de dados
        const success = await saveAlert(device_uuid, parsedData);
        
        if (success) {
          console.log(`✅ Alarme salvo com sucesso`);
        } else {
          console.error(`❌ Falha ao salvar alarme`);
        }
      }
    } catch (error) {
      console.error('Erro ao processar mensagem MQTT:', error);
    }
  });
};

export const getMqttClient = (): MqttClient => {
  return client;
};
