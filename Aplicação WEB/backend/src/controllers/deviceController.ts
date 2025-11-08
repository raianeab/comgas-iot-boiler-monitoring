import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError, AuthorizationError, NotFoundError } from '../utils/errors';
import { canUserAccessDevice } from '../utils/dbHelpers';

export const getData = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { deviceId, startDate, endDate, limit } = req.query;
    const user = req.user;

    if (!user) {
      throw new AuthenticationError('Usuário não autenticado');
    }

    // Verificar permissões
    if (user.role !== 'admin' && user.deviceId && deviceId && user.deviceId !== Number(deviceId)) {
      throw new AuthorizationError('Acesso negado a este dispositivo');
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

    res.status(200).json({ data: result.rows });
  } finally {
    client.release();
  }
});

export const getConfig = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { deviceId } = req.params;
    const user = req.user;

    if (!user) {
      throw new AuthenticationError('Usuário não autenticado');
    }

    // Verificar permissões
    if (user.role !== 'admin' && user.deviceId && user.deviceId !== Number(deviceId)) {
      throw new AuthorizationError('Acesso negado a este dispositivo');
    }

    const result = await client.query(
      'SELECT * FROM device_configs WHERE device_id = $1',
      [deviceId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Configuração do dispositivo');
    }

    res.status(200).json({ config: result.rows[0] });
  } finally {
    client.release();
  }
});

export const updateConfig = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { deviceId } = req.params;
    const user = req.user;

    if (!user) {
      throw new AuthenticationError('Usuário não autenticado');
    }

    // Apenas viewer não pode atualizar
    if (user.role === 'viewer') {
      throw new AuthorizationError('Visualizadores não podem atualizar configurações');
    }

    // Verificar permissões de dispositivo
    if (user.role !== 'admin' && user.role !== 'engenheiro' && user.deviceId && user.deviceId !== Number(deviceId)) {
      throw new AuthorizationError('Acesso negado a este dispositivo');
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
      throw new NotFoundError('Configuração do dispositivo');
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
        
        mqttClient.publish(configTopic, JSON.stringify(configPayload));
      }
    }

    res.status(200).json({ message: 'Configuração atualizada com sucesso', config: result.rows[0] });
  } finally {
    client.release();
  }
});

export const triggerOTA = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { deviceId } = req.params;
  const user = req.user;

  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  // Apenas admin e engenheiro podem realizar OTA
  if (user.role !== 'admin' && user.role !== 'engenheiro') {
    throw new AuthorizationError('Apenas administradores e engenheiros podem realizar OTA');
  }

  // Buscar device_uuid
  const deviceResult = await pool.query(
    'SELECT device_uuid FROM devices WHERE id = $1',
    [deviceId]
  );

  if (deviceResult.rows.length === 0) {
    throw new NotFoundError('Dispositivo');
  }

  const device_uuid = deviceResult.rows[0].device_uuid;

  // Publicar comando OTA no MQTT
  const { getMqttClient } = require('../services/mqttService');
  const mqttClient = getMqttClient();
  
  if (!mqttClient || !mqttClient.connected) {
    throw new Error('Serviço MQTT não disponível');
  }

  const otaTopic = `comgas/prototype/${device_uuid}/ota`;
  const otaPayload = {
    action: 'start',
    version: '2.0.0',
    timestamp: new Date().toISOString()
  };
  
  mqttClient.publish(otaTopic, JSON.stringify(otaPayload));
  
  res.status(200).json({ 
    message: 'OTA iniciado com sucesso',
    deviceId,
    device_uuid,
    status: 'pending'
  });
});

export const getDevices = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const user = req.user;

    if (!user) {
      throw new AuthenticationError('Usuário não autenticado');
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
  } finally {
    client.release();
  }
});
