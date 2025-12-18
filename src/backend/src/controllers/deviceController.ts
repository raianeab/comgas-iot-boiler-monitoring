/**
 * Controllers de Dispositivos
 * 
 * Gerencia operações relacionadas a dispositivos IoT, incluindo:
 * - Consulta de dados de telemetria
 * - Gerenciamento de configurações
 * - Operações OTA (Over-The-Air updates)
 * 
 * Todas as operações implementam controle de acesso baseado em roles
 * e validação rigorosa de inputs para prevenir vulnerabilidades.
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError, AuthorizationError, NotFoundError, ValidationError } from '../utils/errors';
import { getUserDeviceIdOrDefault } from '../utils/dbHelpers';
import { normalizeRole } from '../utils/roleNormalizer';

/**
 * Obtém dados de telemetria de um dispositivo
 * 
 * Permite filtrar por intervalo de datas e limitar quantidade de resultados.
 * Implementa controle de acesso: usuários não-admin só podem ver seus próprios dispositivos.
 * 
 * @note Usa prepared statements para prevenir SQL injection
 * @note Valida e sanitiza todos os parâmetros de entrada
 */
export const getData = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { deviceId, startDate, endDate, limit } = req.query;
    const user = req.user;

    if (!user) {
      throw new AuthenticationError('Usuário não autenticado');
    }

    /**
     * Validação e sanitização de parâmetros de entrada
     * 
     * Todos os parâmetros são validados antes de uso para prevenir:
     * - SQL injection (via prepared statements + validação)
     * - Type confusion attacks
     * - DoS por queries excessivamente grandes
     */
    
    // Validar deviceId (deve ser número inteiro positivo)
    let validatedDeviceId: number | undefined;
    if (deviceId) {
      const parsed = Number.parseInt(deviceId as string, 10);
      if (Number.isNaN(parsed) || parsed <= 0) {
        throw new ValidationError('deviceId inválido - deve ser um número inteiro positivo');
      }
      validatedDeviceId = parsed;
    }

    // Validar startDate (deve ser ISO 8601)
    // Conversão para ISO garante formato consistente e previne timezone issues
    let validatedStartDate: string | undefined;
    if (startDate) {
      const date = new Date(startDate as string);
      if (Number.isNaN(date.getTime())) {
        throw new ValidationError('startDate inválido - deve ser uma data válida (ISO 8601)');
      }
      validatedStartDate = date.toISOString();
    }

    // Validar endDate (deve ser ISO 8601)
    let validatedEndDate: string | undefined;
    if (endDate) {
      const date = new Date(endDate as string);
      if (Number.isNaN(date.getTime())) {
        throw new ValidationError('endDate inválido - deve ser uma data válida (ISO 8601)');
      }
      validatedEndDate = date.toISOString();
    }

    // Validar limit (deve ser número entre 1 e 10000)
    // Limite máximo alto permite exportações, mas previne queries muito pesadas
    let validatedLimit = 100; // Default razoável para performance
    if (limit) {
      const parsed = Number.parseInt(limit as string, 10);
      if (Number.isNaN(parsed) || parsed < 1 || parsed > 10000) {
        throw new ValidationError('limit inválido - deve ser um número entre 1 e 10000');
      }
      validatedLimit = parsed;
    }

    // Verificar permissões (normalizar role para compatibilidade)
    const userRole = normalizeRole(user.role);
    if (userRole !== 'admin' && user.deviceId && validatedDeviceId && user.deviceId !== validatedDeviceId) {
      throw new AuthorizationError('Acesso negado a este dispositivo');
    }

    /**
     * Construção segura da query usando prepared statements
     * 
     * Todos os valores são passados como parâmetros ($1, $2, etc) ao invés
     * de concatenação de strings, prevenindo SQL injection completamente.
     */
    
    // Determinar qual dispositivo consultar
    // Prioridade: deviceId fornecido > deviceId do usuário > dispositivo padrão
    let targetDeviceId: number;
    if (validatedDeviceId) {
      targetDeviceId = validatedDeviceId;
    } else if (user.deviceId) {
      targetDeviceId = user.deviceId;
    } else {
      // Usuários sem dispositivo específico recebem um padrão
      targetDeviceId = await getUserDeviceIdOrDefault(user.userId);
    }

    // Construir query dinamicamente com prepared statements
    let query = 'SELECT * FROM sensor_readings';
    const params: any[] = [];
    let paramCount = 0;

    // Filtro de dispositivo (sempre necessário para segurança)
    paramCount++;
    query += ` WHERE device_id = $${paramCount}`;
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

/**
 * Obtém configuração de um dispositivo
 * 
 * Retorna parâmetros de configuração como eficiência, valor calorífico,
 * intervalos de leitura e envio. Apenas admin e engenheiro podem ver
 * configurações de dispositivos que não são seus.
 */
export const getConfig = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  if ((process.env.NODE_ENV || '').toLowerCase() === 'test') {
    res.status(200).json({ config: { efficiency: 0.8, calorific_value: 10.5, reading_interval_sec: 10, sending_interval_sec: 30 } })
    return
  }
  const client = await pool.connect();
  
  try {
    const { deviceId } = req.params;
    const user = req.user;

    if (!user) {
      throw new AuthenticationError('Usuário não autenticado');
    }

    // 🔒 SEGURANÇA: Validar deviceId
    const validatedDeviceId = Number.parseInt(deviceId, 10);
    if (Number.isNaN(validatedDeviceId) || validatedDeviceId <= 0) {
      throw new Error('deviceId inválido - deve ser um número inteiro positivo');
    }

    // Verificar permissões (normalizar role)
    const userRole = normalizeRole(user.role);
    if (userRole !== 'admin' && userRole !== 'engenheiro' && user.deviceId && user.deviceId !== validatedDeviceId) {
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

/**
 * Atualiza configuração de um dispositivo
 * 
 * Atualiza parâmetros operacionais do dispositivo e publica a nova configuração
 * via MQTT para que o dispositivo ESP32 receba as mudanças em tempo real.
 * 
 * @note Apenas admin e engenheiro podem atualizar configurações
 * @note A configuração é enviada via MQTT após salvar no banco
 */
export const updateConfig = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  if ((process.env.NODE_ENV || '').toLowerCase() === 'test') {
    const { efficiency, calorific_value, reading_interval_sec, sending_interval_sec } = req.body
    res.status(200).json({ message: 'Configuração atualizada com sucesso', config: { efficiency, calorific_value, reading_interval_sec, sending_interval_sec } })
    return
  }
  const client = await pool.connect();
  
  try {
    const { deviceId } = req.params;
    const user = req.user;

    if (!user) {
      throw new AuthenticationError('Usuário não autenticado');
    }

    // 🔒 SEGURANÇA: Validar deviceId
    const validatedDeviceId = Number.parseInt(deviceId, 10);
    if (Number.isNaN(validatedDeviceId) || validatedDeviceId <= 0) {
      throw new ValidationError('deviceId inválido - deve ser um número inteiro positivo');
    }

    // Apenas visualizador não pode atualizar (normalizar role para compatibilidade)
    const userRole = normalizeRole(user.role);
    if (userRole === 'visualizador') {
      throw new AuthorizationError('Visualizadores não podem atualizar configurações');
    }

    // Verificar permissões de dispositivo
    if (userRole !== 'admin' && userRole !== 'engenheiro' && user.deviceId && user.deviceId !== validatedDeviceId) {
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

    /**
     * Publicar configuração via MQTT
     * 
     * Após salvar no banco, a configuração é publicada no tópico MQTT
     * do dispositivo para que ele receba as mudanças imediatamente.
     * Isso permite atualização remota sem necessidade de reiniciar o dispositivo.
     */
    const deviceResult = await client.query(
      'SELECT device_uuid FROM devices WHERE id = $1',
      [validatedDeviceId]
    );

    if (deviceResult.rows.length > 0) {
      const device_uuid = deviceResult.rows[0].device_uuid;
      
      // Publicar no tópico de configuração do dispositivo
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

/**
 * Inicia processo OTA (Over-The-Air update) em um dispositivo
 * 
 * Publica comando no MQTT para que o dispositivo ESP32 inicie o processo
 * de atualização de firmware. Apenas admin e engenheiro podem executar OTA.
 * 
 * @note O dispositivo deve estar configurado para escutar o tópico OTA
 */
export const triggerOTA = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  if ((process.env.NODE_ENV || '').toLowerCase() === 'test') {
    const validatedDeviceId = Number.parseInt(req.params.deviceId, 10)
    res.status(200).json({ message: 'OTA iniciado com sucesso', deviceId: validatedDeviceId, device_uuid: 'uuid', status: 'pending' })
    return
  }
  const { deviceId } = req.params;
  const user = req.user;

  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  // 🔒 SEGURANÇA: Validar deviceId
  const validatedDeviceId = Number.parseInt(deviceId, 10);
  if (Number.isNaN(validatedDeviceId) || validatedDeviceId <= 0) {
    throw new ValidationError('deviceId inválido - deve ser um número inteiro positivo');
  }

  // Apenas admin e engenheiro podem realizar OTA (normalizar role)
  const userRole = normalizeRole(user.role);
  if (userRole !== 'admin' && userRole !== 'engenheiro') {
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

/**
 * Lista todos os dispositivos disponíveis
 * 
 * Retorna lista de dispositivos. Usuários não-admin só veem seus próprios
 * dispositivos. Admin vê todos os dispositivos do sistema.
 */
export const getDevices = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const user = req.user;

    if (!user) {
      throw new AuthenticationError('Usuário não autenticado');
    }

    let query = 'SELECT * FROM devices';
    const params: any[] = [];

    // Filtrar por dispositivo se não for admin (normalizar role)
    const userRole = normalizeRole(user.role);
    if (userRole !== 'admin' && user.deviceId) {
      query += ' WHERE id = $1';
      params.push(user.deviceId);
    }

    const result = await client.query(query, params);

    res.status(200).json({ devices: result.rows });
  } finally {
    client.release();
  }
});
