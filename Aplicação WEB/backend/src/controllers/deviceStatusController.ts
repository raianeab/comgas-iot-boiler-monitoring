/**
 * Controllers de Status de Dispositivos
 * 
 * Gerencia consulta de status de dispositivos IoT, incluindo:
 * - Status online/offline baseado em heartbeat
 * - Última vez que o dispositivo enviou dados
 * - Cálculo dinâmico de timeout baseado na configuração do dispositivo
 * 
 * O status é calculado dinamicamente baseado no intervalo de envio
 * configurado para cada dispositivo, permitindo diferentes frequências
 * sem falsos positivos.
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { getLastStatusForDevice, getActiveErrorForDevice } from '../services/mqttService';
import { formatSeconds } from '../utils/timeFormatter';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Timeout padrão usado quando dispositivo não tem configuração
 * Valor: 15 segundos (fallback conservador)
 */
const DEFAULT_TIMEOUT = 15;

/**
 * Multiplicador para calcular timeout dinâmico
 * 
 * Timeout = sending_interval * TIMEOUT_MULTIPLIER
 * 
 * Valor 2.5 fornece margem de segurança para atrasos de rede
 * sem gerar falsos positivos de dispositivos offline.
 */
const TIMEOUT_MULTIPLIER = 2.5;

/**
 * Obtém status de um dispositivo específico
 * 
 * Calcula status baseado no tempo desde o último heartbeat e no
 * intervalo de envio configurado do dispositivo.
 * 
 * Status possíveis:
 * - online: Dispositivo enviando dados normalmente
 * - warning: Comunicação lenta (70% do timeout)
 * - offline: Sem comunicação há mais que o timeout
 * - unknown: Dispositivo nunca enviou dados
 */
export const getDeviceStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const client = await pool.connect();
  
  try {
    const { device_uuid } = req.params;

    // Buscar último heartbeat E configuração do dispositivo
    const result = await client.query(`
      SELECT 
        h.device_uuid,
        h.last_seen,
        h.status,
        EXTRACT(EPOCH FROM (NOW() - h.last_seen)) as seconds_since_last_seen,
        dc.sending_interval_sec
      FROM device_heartbeat h
      LEFT JOIN devices d ON h.device_uuid = d.device_uuid
      LEFT JOIN device_configs dc ON d.id = dc.device_id
      WHERE h.device_uuid = $1
    `, [device_uuid]);

    if (result.rows.length === 0) {
      return res.status(200).json({
        status: 'unknown',
        last_seen: null,
        seconds_since_last_seen: null,
        message: 'Dispositivo nunca enviou dados'
      });
    }

    const heartbeat = result.rows[0];
    const secondsSinceLastSeen = parseFloat(heartbeat.seconds_since_last_seen);
    
    // Calcular timeout baseado na configuração do dispositivo
    const sendingInterval = heartbeat.sending_interval_sec || (DEFAULT_TIMEOUT / TIMEOUT_MULTIPLIER);
    const deviceTimeout = sendingInterval * TIMEOUT_MULTIPLIER;

    // Determinar status baseado no timeout dinâmico e último status específico
    let status: 'online' | 'warning' | 'offline' | 'error' = 'online';
    let message = 'Dispositivo funcionando normalmente';
    let error_detail: any = null;

    // Verificar último status publicado pelo central
    const activeError = getActiveErrorForDevice(device_uuid);
    const lastStatus = getLastStatusForDevice(device_uuid);
    const nowMs = Date.now();
    const lastStatusRecent = lastStatus && (nowMs - lastStatus.receivedAt) <= deviceTimeout * 1000;
    if (activeError) {
      status = 'error';
      const err = activeError.code as string;
      const sensorId = activeError.sensor_id as string | undefined;
      
      // Mapear nome amigável do sensor
      const friendlySensor = sensorId?.endsWith('-sensorTempIda')
        ? 'Sensor de Temperatura de Ida'
        : sensorId?.endsWith('-sensorTempVolta')
        ? 'Sensor de Temperatura de Volta'
        : sensorId?.endsWith('-sensorVazao')
        ? 'Sensor de Vazão'
        : sensorId;
      
      // Para no_sensor_data e timeout_sensor, mostrar apenas "Erro: Falha no sensor <nome>"
      if (err === 'no_sensor_data' || err === 'timeout_sensor') {
        message = friendlySensor ? `Erro: Falha no sensor ${friendlySensor}` : 'Erro: Falha no sensor';
      } else if (err === 'temp_return_gt_supply') {
        message = 'Erro: Temperatura de volta maior que a de ida';
      } else {
        // Outros erros genéricos
        message = friendlySensor ? `Erro: Falha no sensor ${friendlySensor}` : 'Erro de sensor';
      }
      
      error_detail = { code: err, sensor_id: sensorId };
    } else {
      // Offline/Warning/Online pelo heartbeat
      if (secondsSinceLastSeen > deviceTimeout) {
        status = 'offline';
        message = `Sem comunicação há ${formatSeconds(secondsSinceLastSeen)} (timeout: ${formatSeconds(deviceTimeout)})`;
      } else if (secondsSinceLastSeen > deviceTimeout * 0.7) {
        status = 'warning';
        message = `Comunicação lenta (${formatSeconds(secondsSinceLastSeen)} desde última mensagem)`;
      }
    }

    if (secondsSinceLastSeen > deviceTimeout) {
      status = 'offline';
      message = `Sem comunicação há ${formatSeconds(secondsSinceLastSeen)} (timeout: ${formatSeconds(deviceTimeout)})`;
    } else if (secondsSinceLastSeen > deviceTimeout * 0.7) {
      status = 'warning';
      message = `Comunicação lenta (${formatSeconds(secondsSinceLastSeen)} desde última mensagem)`;
    }

    res.status(200).json({
      status,
      last_seen: heartbeat.last_seen,
      seconds_since_last_seen: secondsSinceLastSeen,
      timeout_threshold: deviceTimeout,
      sending_interval: sendingInterval,
      message,
      error_detail
    });
  } finally {
    client.release();
  }
});

/**
 * Obtém status de todos os dispositivos do sistema
 * 
 * Retorna lista completa de dispositivos com seus respectivos status.
 * Útil para dashboards e visão geral do sistema.
 */
export const getAllDevicesStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const client = await pool.connect();
  
  try {
    // Buscar todos os dispositivos com heartbeat E configurações
    const result = await client.query(`
      SELECT 
        d.device_uuid,
        d.name,
        h.last_seen,
        EXTRACT(EPOCH FROM (NOW() - h.last_seen)) as seconds_since_last_seen,
        dc.sending_interval_sec
      FROM devices d
      LEFT JOIN device_heartbeat h ON d.device_uuid = h.device_uuid
      LEFT JOIN device_configs dc ON d.id = dc.device_id
      ORDER BY d.name
    `);

    const devices = result.rows.map(row => {
      const secondsSinceLastSeen = row.last_seen 
        ? parseFloat(row.seconds_since_last_seen)
        : null;

      // Calcular timeout baseado na configuração do dispositivo
      const sendingInterval = row.sending_interval_sec || (DEFAULT_TIMEOUT / TIMEOUT_MULTIPLIER);
      const deviceTimeout = sendingInterval * TIMEOUT_MULTIPLIER;

      let status = 'unknown';
      if (secondsSinceLastSeen !== null) {
        if (secondsSinceLastSeen > deviceTimeout) {
          status = 'offline';
        } else if (secondsSinceLastSeen > deviceTimeout * 0.7) {
          status = 'warning';
        } else {
          status = 'online';
        }
      }

      return {
        device_uuid: row.device_uuid,
        name: row.name,
        status,
        last_seen: row.last_seen,
        seconds_since_last_seen: secondsSinceLastSeen,
        timeout_threshold: deviceTimeout,
        sending_interval: sendingInterval
      };
    });

    res.status(200).json({ devices });
  } finally {
    client.release();
  }
});
