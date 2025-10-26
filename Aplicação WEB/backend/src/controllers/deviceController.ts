import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';

export const getData = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { deviceId } = req.query;
    const user = req.user;

    if (!user) {
      res.status(401).json({ error: 'Usuário não autenticado' });
      return;
    }

    // Verificar permissões
    if (user.role !== 'admin' && user.deviceId && deviceId && user.deviceId !== Number(deviceId)) {
      res.status(403).json({ error: 'Acesso negado a este dispositivo' });
      return;
    }

    // Construir query
    let query = 'SELECT * FROM sensor_readings';
    const params: any[] = [];

    if (deviceId) {
      query += ' WHERE device_id = $1';
      params.push(deviceId);
    } else if (user.deviceId) {
      query += ' WHERE device_id = $1';
      params.push(user.deviceId);
    }

    query += ' ORDER BY time DESC LIMIT 100';

    const result = await client.query(query, params);

    // Debug: Log primeira linha
    if (result.rows.length > 0) {
      console.log('📊 Primeira leitura:', {
        time: result.rows[0].time,
        type: typeof result.rows[0].time,
        temperature_ida: result.rows[0].temperature_ida
      });
    }

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Erro ao buscar dados:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  } finally {
    client.release();
  }
};

export const getConfig = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { deviceId } = req.params;
    const user = req.user;

    if (!user) {
      res.status(401).json({ error: 'Usuário não autenticado' });
      return;
    }

    // Verificar permissões
    if (user.role !== 'admin' && user.deviceId && user.deviceId !== Number(deviceId)) {
      res.status(403).json({ error: 'Acesso negado a este dispositivo' });
      return;
    }

    const result = await client.query(
      'SELECT * FROM device_configs WHERE device_id = $1',
      [deviceId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Configuração não encontrada' });
      return;
    }

    res.status(200).json({ config: result.rows[0] });
  } catch (error) {
    console.error('Erro ao buscar configuração:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  } finally {
    client.release();
  }
};

export const updateConfig = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { deviceId } = req.params;
    const user = req.user;

    if (!user) {
      res.status(401).json({ error: 'Usuário não autenticado' });
      return;
    }

    // Apenas admin e operator podem atualizar configurações
    if (user.role === 'viewer') {
      res.status(403).json({ error: 'Permissão negada' });
      return;
    }

    // Verificar permissões de dispositivo
    if (user.role !== 'admin' && user.deviceId && user.deviceId !== Number(deviceId)) {
      res.status(403).json({ error: 'Acesso negado a este dispositivo' });
      return;
    }

    const { efficiency, calorific_value, reading_interval_sec, sending_interval_sec } = req.body;

    const result = await client.query(
      `UPDATE device_configs 
       SET efficiency = $1, calorific_value = $2, reading_interval_sec = $3, 
           sending_interval_sec = $4, updated_at = NOW()
       WHERE device_id = $5
       RETURNING *`,
      [efficiency, calorific_value, reading_interval_sec, sending_interval_sec, deviceId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Configuração não encontrada' });
      return;
    }

    res.status(200).json({ message: 'Configuração atualizada com sucesso', config: result.rows[0] });
  } catch (error) {
    console.error('Erro ao atualizar configuração:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  } finally {
    client.release();
  }
};

export const triggerOTA = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { deviceId } = req.params;
    const user = req.user;

    if (!user) {
      res.status(401).json({ error: 'Usuário não autenticado' });
      return;
    }

    // Apenas admin pode realizar OTA
    if (user.role !== 'admin') {
      res.status(403).json({ error: 'Permissão negada' });
      return;
    }

    // TODO: Implementar lógica de OTA via MQTT
    // Publicar mensagem no tópico comgas/prototype/{device_uuid}/ota

    res.status(200).json({ 
      message: 'OTA iniciado com sucesso',
      deviceId,
      status: 'pending'
    });
  } catch (error) {
    console.error('Erro ao iniciar OTA:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

export const getDevices = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const user = req.user;

    if (!user) {
      res.status(401).json({ error: 'Usuário não autenticado' });
      return;
    }

    let query = 'SELECT * FROM devices';
    const params: any[] = [];

    // Filtrar por dispositivo se não for admin
    if (user.role !== 'admin' && user.deviceId) {
      query += ' WHERE id = $1';
      params.push(user.deviceId);
    }

    const result = await client.query(query, params);

    res.status(200).json({ devices: result.rows });
  } catch (error) {
    console.error('Erro ao buscar dispositivos:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  } finally {
    client.release();
  }
};
