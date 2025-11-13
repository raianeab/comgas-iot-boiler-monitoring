/**
 * Serviço MQTT para Comunicação com Dispositivos IoT
 * 
 * Este serviço gerencia a conexão com o broker MQTT e processa mensagens
 * recebidas dos dispositivos ESP32. Implementa o padrão pub/sub do MQTT
 * para receber dados de telemetria em tempo real.
 * 
 * Fluxo de dados:
 * 1. ESP32 publica dados no tópico: comgas/prototype/{device_uuid}/telemetry
 * 2. Backend subscreve e recebe mensagens
 * 3. Dados são salvos no banco e regras de alarme são avaliadas
 * 
 * Arquitetura:
 * - Conexão persistente com o broker MQTT
 * - Processamento assíncrono de mensagens
 * - Atualização de heartbeat para detectar dispositivos offline
 */

import mqtt, { MqttClient } from 'mqtt';
import dotenv from 'dotenv';
import { saveTelemetryData, saveAlert, updateDeviceHeartbeat } from './databaseService';
import { evaluateAlertRules } from './alertEvaluationService';
import pool from '../config/supabaseClient';

dotenv.config();

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
// Tópico com wildcard (+) para receber dados de todos os dispositivos
// Formato: comgas/prototype/{device_uuid}/telemetry
const TELEMETRY_TOPIC = 'comgas/prototype/+/telemetry';

let client: MqttClient;

/**
 * Timeout para considerar dispositivo offline (em segundos)
 * 
 * Se um dispositivo não enviar dados por este período, será marcado como offline.
 * Valor: 3x o intervalo de envio (5s) para tolerar pequenos atrasos de rede.
 */
const DEVICE_TIMEOUT = 15;

/**
 * Inicia o cliente MQTT e configura handlers de eventos
 * 
 * Esta função deve ser chamada uma vez na inicialização do servidor.
 * Estabelece conexão persistente com o broker e subscreve aos tópicos necessários.
 */
export const startMqttClient = (): void => {
  client = mqtt.connect(MQTT_BROKER_URL);

  /**
   * Handler de conexão
   * Chamado quando a conexão com o broker é estabelecida
   */
  client.on('connect', () => {
    console.log(`Conectado ao broker MQTT: ${MQTT_BROKER_URL}`);

    // Subscrever ao tópico de telemetria usando wildcard (+)
    // O wildcard permite receber mensagens de todos os dispositivos
    client.subscribe(TELEMETRY_TOPIC, (err) => {
      if (err) {
        console.error('Erro ao assinar tópico de telemetria:', err);
      } else {
        console.log(`✅ Assinado no tópico: ${TELEMETRY_TOPIC}`);
        console.log('📊 IoT envia dados brutos → Backend processa alarmes');
      }
    });
  });

  /**
   * Handler de erros de conexão
   * Loga erros mas não interrompe a aplicação (pode tentar reconectar)
   */
  client.on('error', (error) => {
    console.error('Erro na conexão MQTT:', error);
  });

  /**
   * Handler de fechamento de conexão
   * Pode ser usado para implementar lógica de reconexão
   */
  client.on('close', () => {
    console.log('Conexão MQTT fechada');
  });

  /**
   * Handler de mensagens recebidas
   * 
   * Processa cada mensagem MQTT recebida:
   * 1. Extrai device_uuid do tópico
   * 2. Atualiza heartbeat do dispositivo
   * 3. Salva telemetria no banco
   * 4. Avalia regras de alarme
   * 
   * IMPORTANTE: Este handler é assíncrono mas não espera conclusão.
   * Múltiplas mensagens podem ser processadas em paralelo.
   */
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

      // Parsear payload JSON (dispositivos enviam dados em JSON)
      const parsedData = JSON.parse(payload);

      if (messageType === 'telemetry') {
        console.log(`📊 Telemetria recebida do dispositivo ${device_uuid}`);

        // Atualizar heartbeat - marca dispositivo como online
        // Usado para detectar dispositivos offline
        await updateDeviceHeartbeat(device_uuid);

        // Salvar dados de telemetria no banco de dados
        const success = await saveTelemetryData(device_uuid, parsedData);

        if (success) {
          console.log(`✅ Telemetria processada com sucesso para ${device_uuid}`);

          // Buscar device_id do banco para avaliar regras
          // device_uuid é o identificador do dispositivo, device_id é a PK do banco
          try {
            const deviceResult = await pool.query(
              'SELECT id FROM devices WHERE device_uuid = $1',
              [device_uuid]
            );

            if (deviceResult.rows.length > 0) {
              const deviceId = deviceResult.rows[0].id;

              /**
               * Avaliar regras de alarme personalizadas
               * 
               * Este processo verifica se os dados recebidos violam alguma
               * regra de alarme configurada pelo usuário e cria alertas se necessário.
               * 
               * Nota: Alarmes não são mais enviados diretamente pelos dispositivos.
               * Todo processamento de alarmes é feito no backend para maior controle
               * e flexibilidade.
               */
              await evaluateAlertRules(deviceId, parsedData);
            }
          } catch (error) {
            console.error('Erro ao avaliar regras de alarme:', error);
          }
        } else {
          console.error(`❌ Falha ao processar telemetria para ${device_uuid}`);
        }
      }
    } catch (error) {
      // Erros no processamento de mensagens não devem quebrar o serviço
      // Logamos o erro mas continuamos processando outras mensagens
      console.error('Erro ao processar mensagem MQTT:', error);
    }
  });
};

export const getMqttClient = (): MqttClient => {
  return client;
};
