import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError, AuthorizationError, NotFoundError, ValidationError } from '../utils/errors';
import { canUserAccessDevice, getUserDeviceIdOrDefault } from '../utils/dbHelpers';

export const getData = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { deviceId, startDate, endDate, limit } = req.query;
    const user = req.user;

    if (!user) {
      throw new AuthenticationError('Usuário não autenticado');
    }

    // 🔒 SEGURANÇA: Validar e sanitizar entradas
    // Validar deviceId (deve ser número inteiro positivo)
    let validatedDeviceId: number | undefined;
    if (deviceId) {
      const parsed = parseInt(deviceId as string, 10);
      if (isNaN(parsed) || parsed <= 0) {
        throw new ValidationError('deviceId inválido - deve ser um número inteiro positivo');
      }
      validatedDeviceId = parsed;
    }

    // Validar startDate (deve ser ISO 8601)
    let validatedStartDate: string | undefined;
    if (startDate) {
      const date = new Date(startDate as string);
      if (isNaN(date.getTime())) {
        throw new ValidationError('startDate inválido - deve ser uma data válida (ISO 8601)');
      }
      validatedStartDate = date.toISOString();
    }

    // Validar endDate (deve ser ISO 8601)
    let validatedEndDate: string | undefined;
    if (endDate) {
      const date = new Date(endDate as string);
      if (isNaN(date.getTime())) {
        throw new ValidationError('endDate inválido - deve ser uma data válida (ISO 8601)');
      }
      validatedEndDate = date.toISOString();
    }

    // Validar limit (deve ser número entre 1 e 10000 para permitir exportações)
    let validatedLimit = 100; // Default
    if (limit) {
      const parsed = parseInt(limit as string, 10);
      if (isNaN(parsed) || parsed < 1 || parsed > 10000) {
        throw new ValidationError('limit inválido - deve ser um número entre 1 e 10000');
      }
      validatedLimit = parsed;
    }

    // Verificar permissões
    if (user.role !== 'admin' && user.deviceId && validatedDeviceId && user.deviceId !== validatedDeviceId) {
      throw new AuthorizationError('Acesso negado a este dispositivo');
    }

    // 🔒 SEGURANÇA: Construir query com prepared statements corretos
    // Obter deviceId do usuário ou usar o fornecido
    let targetDeviceId: number;
    if (validatedDeviceId) {
      targetDeviceId = validatedDeviceId;
    } else if (user.deviceId) {
      targetDeviceId = user.deviceId;
    } else {
      // Se o usuário não tem deviceId, buscar um padrão (para usuários sem dispositivo específico)
      targetDeviceId = await getUserDeviceIdOrDefault(user.userId);
    }

    let query = 'SELECT * FROM sensor_readings';
    const params: any[] = [];
    let paramCount = 0;

    // Filtro de dispositivo (sempre necessário)
    paramCount++;
    query += ` WHERE device_id = $${paramCount}`; // ✅ Prepared statement correto
    params.push(targetDeviceId);

    // Filtro de data inicial
    if (validatedStartDate) {
      paramCount++;
      query += ` AND time >= $${paramCount}::timestamp`; // ✅ Prepared statement correto
      params.push(validatedStartDate);
    }

    // Filtro de data final
    if (validatedEndDate) {
      paramCount++;
      query += ` AND time <= $${paramCount}::timestamp`; // ✅ Prepared statement correto
      params.push(validatedEndDate);
    }

    query += ' ORDER BY time DESC';

    // Limite de resultados
    paramCount++;
    query += ` LIMIT $${paramCount}`; // ✅ Prepared statement correto
    params.push(validatedLimit);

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

    // 🔒 SEGURANÇA: Validar deviceId
    const validatedDeviceId = parseInt(deviceId, 10);
    if (isNaN(validatedDeviceId) || validatedDeviceId <= 0) {
      throw new Error('deviceId inválido - deve ser um número inteiro positivo');
    }

    // Verificar permissões
    if (user.role !== 'admin' && user.role !== 'engenheiro' && user.deviceId && user.deviceId !== validatedDeviceId) {
      throw new AuthorizationError('Acesso negado a este dispositivo');
    }

    const result = await client.query(
      'SELECT * FROM device_configs WHERE device_id = $1',
      [validatedDeviceId]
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

    // 🔒 SEGURANÇA: Validar deviceId
    const validatedDeviceId = parseInt(deviceId, 10);
    if (isNaN(validatedDeviceId) || validatedDeviceId <= 0) {
      throw new ValidationError('deviceId inválido - deve ser um número inteiro positivo');
    }

    // Apenas viewer não pode atualizar
    if (user.role === 'viewer') {
      throw new AuthorizationError('Visualizadores não podem atualizar configurações');
    }

    // Verificar permissões de dispositivo
    if (user.role !== 'admin' && user.role !== 'engenheiro' && user.deviceId && user.deviceId !== validatedDeviceId) {
      throw new AuthorizationError('Acesso negado a este dispositivo');
    }

    const { efficiency, calorific_value, reading_interval_sec, sending_interval_sec } = req.body;

    // 🔒 SEGURANÇA: Validar valores numéricos
    if (typeof efficiency !== 'number' || efficiency < 0 || efficiency > 1) {
      throw new ValidationError('efficiency inválido - deve ser um número entre 0 e 1');
    }
    if (typeof calorific_value !== 'number' || calorific_value <= 0) {
      throw new ValidationError('calorific_value inválido - deve ser um número positivo');
    }
    if (typeof reading_interval_sec !== 'number' || reading_interval_sec < 1) {
      throw new ValidationError('reading_interval_sec inválido - deve ser um número >= 1');
    }
    if (typeof sending_interval_sec !== 'number' || sending_interval_sec < 1) {
      throw new ValidationError('sending_interval_sec inválido - deve ser um número >= 1');
    }

    // 1. Atualizar no banco de dados
    const result = await client.query(
      `UPDATE device_configs 
       SET efficiency = $1, calorific_value = $2, reading_interval_sec = $3, 
           sending_interval_sec = $4, updated_at = NOW()
       WHERE device_id = $5
       RETURNING *`,
      [efficiency, calorific_value, reading_interval_sec, sending_interval_sec, validatedDeviceId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Configuração do dispositivo');
    }

    // 2. Buscar device_uuid para publicar no MQTT
    const deviceResult = await client.query(
      'SELECT device_uuid FROM devices WHERE id = $1',
      [validatedDeviceId]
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

  // 🔒 SEGURANÇA: Validar deviceId
  const validatedDeviceId = parseInt(deviceId, 10);
  if (isNaN(validatedDeviceId) || validatedDeviceId <= 0) {
    throw new ValidationError('deviceId inválido - deve ser um número inteiro positivo');
  }

  // Apenas admin e engenheiro podem realizar OTA
  if (user.role !== 'admin' && user.role !== 'engenheiro') {
    throw new AuthorizationError('Apenas administradores e engenheiros podem realizar OTA');
  }

  // Buscar device_uuid
  const deviceResult = await pool.query(
    'SELECT device_uuid FROM devices WHERE id = $1',
    [validatedDeviceId]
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
    deviceId: validatedDeviceId,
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
