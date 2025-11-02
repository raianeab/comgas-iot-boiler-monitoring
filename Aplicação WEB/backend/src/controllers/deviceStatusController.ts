import { Request, Response } from 'express';
import pool from '../config/supabaseClient';
import { formatSeconds } from '../utils/timeFormatter';

const DEFAULT_TIMEOUT = 15; // segundos (fallback se não houver configuração)
const TIMEOUT_MULTIPLIER = 2.5; // Margem de segurança: timeout = sending_interval * 2.5

export const getDeviceStatus = async (req: Request, res: Response) => {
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

    // Determinar status baseado no timeout dinâmico
    let status = 'online';
    let message = 'Dispositivo funcionando normalmente';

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
      message
    });

  } catch (error) {
    console.error('Erro ao buscar status do dispositivo:', error);
    res.status(500).json({ error: 'Erro ao buscar status do dispositivo' });
  } finally {
    client.release();
  }
};

export const getAllDevicesStatus = async (req: Request, res: Response) => {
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

  } catch (error) {
    console.error('Erro ao buscar status dos dispositivos:', error);
    res.status(500).json({ error: 'Erro ao buscar status dos dispositivos' });
  } finally {
    client.release();
  }
};
