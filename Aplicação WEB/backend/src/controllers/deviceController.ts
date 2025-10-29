import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';

export const getData = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { deviceId, startDate, endDate, limit } = req.query;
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
    let paramCount = 0;

    // Filtro de dispositivo
    const targetDeviceId = deviceId || user.deviceId;
    if (targetDeviceId) {
      paramCount++;
      query += ` WHERE device_id = $${paramCount}`;
      params.push(targetDeviceId);
    }

    // Filtro de data inicial
    if (startDate) {
      paramCount++;
      query += targetDeviceId ? ' AND' : ' WHERE';
      query += ` time >= $${paramCount}::timestamp`;
      params.push(startDate);
    }

    // Filtro de data final
    if (endDate) {
      paramCount++;
      query += (targetDeviceId || startDate) ? ' AND' : ' WHERE';
      query += ` time <= $${paramCount}::timestamp`;
      params.push(endDate);
    }

    query += ' ORDER BY time DESC';

    // Limite de resultados
    const resultLimit = limit ? parseInt(limit as string) : 100;
    paramCount++;
    query += ` LIMIT $${paramCount}`;
    params.push(resultLimit);

    const result = await client.query(query, params);

    // Debug: Log primeira linha
    if (result.rows.length > 0) {
      console.log('📊 Primeira leitura:', {
        time: result.rows[0].time,
        type: typeof result.rows[0].time,
        temperature_ida: result.rows[0].temperature_ida,
        filters: { startDate, endDate, limit: resultLimit }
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

    console.log('🔧 Update Config - User:', user?.userId, 'Role:', user?.role, 'DeviceId:', deviceId);

    if (!user) {
      res.status(401).json({ error: 'Usuário não autenticado' });
      return;
    }

    // Apenas viewer não pode atualizar
    if (user.role === 'viewer') {
      console.log('❌ Permissão negada: usuário é viewer');
      res.status(403).json({ error: 'Permissão negada' });
      return;
    }

    // Verificar permissões de dispositivo
    if (user.role !== 'admin' && user.role !== 'engenheiro' && user.deviceId && user.deviceId !== Number(deviceId)) {
      console.log('❌ Acesso negado: dispositivo não autorizado');
      res.status(403).json({ error: 'Acesso negado a este dispositivo' });
      return;
    }

    const { efficiency, calorific_value, reading_interval_sec, sending_interval_sec } = req.body;

    // 1. Atualizar no banco de dados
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

    // 2. Buscar device_uuid para publicar no MQTT
    const deviceResult = await client.query(
      'SELECT device_uuid FROM devices WHERE id = $1',
      [deviceId]
    );

    if (deviceResult.rows.length > 0) {
      const device_uuid = deviceResult.rows[0].device_uuid;
      
      // 3. Publicar configuração no MQTT
      const { getMqttClient } = require('../services/mqttService');
      const mqttClient = getMqttClient();
      
      if (mqttClient && mqttClient.connected) {
        const configTopic = `comgas/prototype/${device_uuid}/config`;
        const configPayload = {
          efficiency,
          calorific_value,
          reading_interval_sec,
          sending_interval_sec
        };
        
        mqttClient.publish(configTopic, JSON.stringify(configPayload), (err: Error | undefined) => {
          if (err) {
            console.error('❌ Erro ao publicar configuração no MQTT:', err);
          } else {
            console.log('✅ Configuração publicada no MQTT:', configTopic);
            console.log('📤 Payload:', configPayload);
          }
        });
      } else {
        console.warn('⚠️  Cliente MQTT não conectado. Configuração salva apenas no banco.');
      }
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

    console.log('📦 Trigger OTA - User:', user?.userId, 'Role:', user?.role, 'DeviceId:', deviceId);

    if (!user) {
      res.status(401).json({ error: 'Usuário não autenticado' });
      return;
    }

    // Apenas admin e engenheiro podem realizar OTA
    if (user.role !== 'admin' && user.role !== 'engenheiro') {
      console.log('❌ Permissão negada para OTA: role =', user.role);
      res.status(403).json({ error: 'Permissão negada. Apenas administradores e engenheiros podem realizar OTA.' });
      return;
    }

    // Buscar device_uuid
    const deviceResult = await pool.query(
      'SELECT device_uuid FROM devices WHERE id = $1',
      [deviceId]
    );

    if (deviceResult.rows.length === 0) {
      res.status(404).json({ error: 'Dispositivo não encontrado' });
      return;
    }

    const device_uuid = deviceResult.rows[0].device_uuid;

    // Publicar comando OTA no MQTT
    const { getMqttClient } = require('../services/mqttService');
    const mqttClient = getMqttClient();
    
    if (mqttClient && mqttClient.connected) {
      const otaTopic = `comgas/prototype/${device_uuid}/ota`;
      const otaPayload = {
        action: 'start',
        version: '2.0.0',
        timestamp: new Date().toISOString()
      };
      
      mqttClient.publish(otaTopic, JSON.stringify(otaPayload), (err: Error | undefined) => {
        if (err) {
          console.error('❌ Erro ao publicar OTA no MQTT:', err);
        } else {
          console.log('✅ Comando OTA publicado no MQTT:', otaTopic);
          console.log('📤 Payload:', otaPayload);
        }
      });
      
      console.log('✅ OTA autorizado para role:', user.role);
      
      res.status(200).json({ 
        message: 'OTA iniciado com sucesso',
        deviceId,
        device_uuid,
        status: 'pending'
      });
    } else {
      console.error('❌ Cliente MQTT não conectado');
      res.status(503).json({ error: 'Serviço MQTT não disponível' });
    }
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
