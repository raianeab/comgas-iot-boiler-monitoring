import { Request, Response } from 'express';
import pool from '../config/supabaseClient';

export const getAlerts = async (req: Request, res: Response) => {
  const client = await pool.connect();
  
  try {
    const userId = (req as any).user?.userId;
    const limit = parseInt(req.query.limit as string) || 10;
    
    // Buscar device_id do usuário
    const userResult = await pool.query(
      'SELECT can_access_device_id FROM user_profiles WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    const deviceId = userResult.rows[0].can_access_device_id;
    
    // Se o usuário não tem device_id específico (NULL), buscar o primeiro dispositivo
    let finalDeviceId = deviceId;
    if (!finalDeviceId) {
      const deviceResult = await pool.query('SELECT id FROM devices LIMIT 1');
      if (deviceResult.rows.length === 0) {
        return res.status(404).json({ error: 'Nenhum dispositivo encontrado no sistema' });
      }
      finalDeviceId = deviceResult.rows[0].id;
    }

    // Buscar alertas recentes
    const result = await client.query(
      `SELECT id, type, severity, message, value, threshold, timestamp, acknowledged, created_at
       FROM alerts
       WHERE device_id = $1
       ORDER BY timestamp DESC
       LIMIT $2`,
      [finalDeviceId, limit]
    );

    res.status(200).json({
      alerts: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    console.error('Erro ao buscar alertas:', error);
    res.status(500).json({ error: 'Erro ao buscar alertas' });
  } finally {
    client.release();
  }
};

export const acknowledgeAlert = async (req: Request, res: Response) => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;
    
    await client.query(
      'UPDATE alerts SET acknowledged = TRUE WHERE id = $1',
      [id]
    );

    res.status(200).json({ message: 'Alerta reconhecido com sucesso' });
  } catch (error) {
    console.error('Erro ao reconhecer alerta:', error);
    res.status(500).json({ error: 'Erro ao reconhecer alerta' });
  } finally {
    client.release();
  }
};
