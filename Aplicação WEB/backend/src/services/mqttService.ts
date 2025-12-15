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
import { saveTelemetryData, updateDeviceHeartbeat } from './databaseService';
import { evaluateAlertRules } from './alertEvaluationService';
import pool from '../config/supabaseClient';

dotenv.config();

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
// Tópicos com wildcard (+) para receber dados de todos os dispositivos
// Formatos: comgas/prototype/{device_uuid}/telemetry e /status
const TELEMETRY_TOPIC = 'comgas/prototype/550e8400-e29b-41d4-a716-446655440000/telemetry';
const STATUS_TOPIC = 'comgas/prototype/550e8400-e29b-41d4-a716-446655440000/status';

// Último status recebido por dispositivo central (em memória)
const lastStatusByUuid: Record<string, { payload: any; receivedAt: number }> = {};
// Erro ativo latched: persiste até receber status 'ok'
const activeErrorByUuid: Record<string, { code: string; sensor_id?: string; since: number }> = {};
// Histórico recente de erros para exibição na seção de alertas
type RecentError = {
  id: string;
  device_uuid: string;
  sensor_id?: string;
  code: string;
  severity: 'low' | 'medium' | 'high';
  timestamp: number;
  timestamp_formatted: string;
  raw?: any;
};
const recentErrors: RecentError[] = [];
const MAX_RECENT_ERRORS = 100;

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

    // Subscrever ao tópico de status dos dispositivos centrais
    client.subscribe(STATUS_TOPIC, (err) => {
      if (err) {
        console.error('Erro ao assinar tópico de status:', err);
      } else {
        console.log(`✅ Assinado no tópico: ${STATUS_TOPIC}`);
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
      const messageType = topicParts[3]; // 'telemetry' | 'status'
      const payload = message.toString();

      // Parsear payload JSON (dispositivos enviam dados em JSON)
      const raw = JSON.parse(payload);
      // Normalizar chaves de telemetria para o schema esperado pelo banco
      const parsedData: any = {
        temperature_ida: raw.temperature_ida ?? raw.temperatura_ida,
        temperature_retorno: raw.temperature_retorno ?? raw.temperatura_volta,
        flow_rate_lpm: raw.flow_rate_lpm ?? raw.vazao_lpm,
        calculated_kwh: raw.calculated_kwh ?? raw.energy_kwh,
        gas_m3: raw.gas_m3,
      };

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
      } else if (messageType === 'status') {
        // Guardar último status para consulta pela API de status
        lastStatusByUuid[device_uuid] = { payload: raw, receivedAt: Date.now() };
        
        // Qualquer status diferente de "ok" é considerado erro
        // Isso inclui: "error", undefined, null, ou qualquer outro valor
        if (raw.status !== 'ok' && raw.error) {
          const prev = activeErrorByUuid[device_uuid];
          const changed = !prev || prev.code !== raw.error || prev.sensor_id !== raw.sensor_id;
          activeErrorByUuid[device_uuid] = {
            code: raw.error,
            sensor_id: raw.sensor_id,
            since: prev ? prev.since : Date.now(),
          };
          // Registrar no histórico somente quando muda o erro (evita spam)
          if (changed) {
            const ts = Date.now();
            const fmt = new Date(ts).toLocaleString('pt-BR', { hour12: false });
            const sev: RecentError['severity'] = raw.error === 'timeout_sensor' || raw.error === 'no_sensor_data' ? 'high'
              : raw.error === 'temp_return_gt_supply' ? 'medium'
              : 'high';
            const id = `${device_uuid}:${raw.sensor_id || ''}:${raw.error}:${ts}`;
            recentErrors.unshift({
              id,
              device_uuid,
              sensor_id: raw.sensor_id,
              code: raw.error,
              severity: sev,
              timestamp: ts,
              timestamp_formatted: fmt,
              raw,
            });
            if (recentErrors.length > MAX_RECENT_ERRORS) recentErrors.pop();
          }
          console.log(`❌ ERRO recebido de ${device_uuid}: ${raw.error} (sensor: ${raw.sensor_id || 'N/A'})`);
        } else if (raw.status === 'ok') {
          delete activeErrorByUuid[device_uuid];
          console.log(`✅ Status OK recebido de ${device_uuid}`);
        } else {
          // Status não é "ok" mas também não tem campo "error"
          console.log(`🟡 Status desconhecido recebido de ${device_uuid}:`, raw);
        }
        
        // Atualizar heartbeat também ao receber status (considera conectado)
        await updateDeviceHeartbeat(device_uuid);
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

export const getLastStatusForDevice = (deviceUuid: string): { payload: any; receivedAt: number } | null => {
  return lastStatusByUuid[deviceUuid] || null;
};

export const getActiveErrorForDevice = (deviceUuid: string): { code: string; sensor_id?: string; since: number } | null => {
  return activeErrorByUuid[deviceUuid] || null;
};

export const getActiveStatusErrors = (): RecentError[] => {
  const list: RecentError[] = [];
  for (const uuid of Object.keys(activeErrorByUuid)) {
    const err = activeErrorByUuid[uuid];
    const fmt = new Date(err.since).toLocaleString('pt-BR', { hour12: false });
    const sev: RecentError['severity'] = err.code === 'timeout_sensor' ? 'high'
      : err.code === 'temp_return_gt_supply' ? 'medium'
      : 'high';
    list.push({
      id: `${uuid}:${err.sensor_id || ''}:${err.code}:${err.since}`,
      device_uuid: uuid,
      sensor_id: err.sensor_id,
      code: err.code,
      severity: sev,
      timestamp: err.since,
      timestamp_formatted: fmt,
    });
  }
  return list;
};

export const getRecentStatusErrors = (): RecentError[] => {
  return recentErrors.slice(0, 50);
};

export const deleteRecentStatusError = (id: string): boolean => {
  const idx = recentErrors.findIndex((e) => e.id === id);
  if (idx >= 0) {
    recentErrors.splice(idx, 1);
    return true;
  }
  return false;
};
