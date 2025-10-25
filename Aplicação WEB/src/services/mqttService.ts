import mqtt, { MqttClient } from 'mqtt';
import dotenv from 'dotenv';
import { saveTelemetryData } from './databaseService';

dotenv.config();

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
const TELEMETRY_TOPIC = 'comgas/prototype/+/telemetry';

let client: MqttClient;

export const startMqttClient = (): void => {
  client = mqtt.connect(MQTT_BROKER_URL);

  client.on('connect', () => {
    console.log(`Conectado ao broker MQTT: ${MQTT_BROKER_URL}`);
    
    client.subscribe(TELEMETRY_TOPIC, (err) => {
      if (err) {
        console.error('Erro ao assinar tópico:', err);
      } else {
        console.log(`Assinado no tópico: ${TELEMETRY_TOPIC}`);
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
      // Extrair device_uuid do tópico: comgas/prototype/{device_uuid}/telemetry
      const topicParts = topic.split('/');
      if (topicParts.length !== 4) {
        console.error('Formato de tópico inválido:', topic);
        return;
      }

      const device_uuid = topicParts[2];
      const payload = message.toString();
      
      console.log(`Mensagem recebida do dispositivo ${device_uuid}`);

      // Parsear payload JSON
      const parsedData = JSON.parse(payload);

      // Salvar no banco de dados
      const success = await saveTelemetryData(device_uuid, parsedData);
      
      if (success) {
        console.log(`Telemetria processada com sucesso para ${device_uuid}`);
      } else {
        console.error(`Falha ao processar telemetria para ${device_uuid}`);
      }
    } catch (error) {
      console.error('Erro ao processar mensagem MQTT:', error);
    }
  });
};

export const getMqttClient = (): MqttClient => {
  return client;
};
