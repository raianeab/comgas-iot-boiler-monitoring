import { Request, Response } from 'express';
import pool from '../config/supabaseClient';

const DEVICE_TIMEOUT = 15; // segundos

export const getDeviceStatus = async (req: Request, res: Response) => {
  const client = await pool.connect();
  
  try {
    const { device_uuid } = req.params;

    // Buscar último heartbeat
    const result = await client.query(`
      SELECT 
        device_uuid,
        last_seen,
        status,
        EXTRACT(EPOCH FROM (NOW() - last_seen)) as seconds_since_last_seen
      FROM device_heartbeat
      WHERE device_uuid = $1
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

    // Determinar status baseado no timeout
    let status = 'online';
    let message = 'Dispositivo funcionando normalmente';

    if (secondsSinceLastSeen > DEVICE_TIMEOUT) {
      status = 'offline';
      message = `Sem comunicação há ${Math.floor(secondsSinceLastSeen)}s (timeout: ${DEVICE_TIMEOUT}s)`;
    } else if (secondsSinceLastSeen > DEVICE_TIMEOUT * 0.7) {
      status = 'warning';
      message = `Comunicação lenta (${Math.floor(secondsSinceLastSeen)}s desde última mensagem)`;
    }

    res.status(200).json({
      status,
      last_seen: heartbeat.last_seen,
      seconds_since_last_seen: secondsSinceLastSeen,
      timeout_threshold: DEVICE_TIMEOUT,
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
    // Buscar todos os dispositivos com heartbeat
    const result = await client.query(`
      SELECT 
        d.device_uuid,
        d.name,
        h.last_seen,
        EXTRACT(EPOCH FROM (NOW() - h.last_seen)) as seconds_since_last_seen
      FROM devices d
      LEFT JOIN device_heartbeat h ON d.device_uuid = h.device_uuid
      ORDER BY d.name
    `);

    const devices = result.rows.map(row => {
      const secondsSinceLastSeen = row.last_seen 
        ? parseFloat(row.seconds_since_last_seen)
        : null;

      let status = 'unknown';
      if (secondsSinceLastSeen !== null) {
        if (secondsSinceLastSeen > DEVICE_TIMEOUT) {
          status = 'offline';
        } else if (secondsSinceLastSeen > DEVICE_TIMEOUT * 0.7) {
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
        seconds_since_last_seen: secondsSinceLastSeen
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
