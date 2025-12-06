/**
 * Controller de Debug
 * Endpoints para diagnosticar problemas de dados
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError } from '../utils/errors';
import { getUserDeviceIdOrDefault } from '../utils/dbHelpers';

/**
 * Verifica os últimos dados inseridos no banco
 */
export const getLatestReadings = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;

  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  const deviceId = await getUserDeviceIdOrDefault(user.userId);

  // Buscar últimas 10 leituras
  const result = await pool.query(
    `SELECT 
      time,
      temperature_ida,
      temperature_retorno,
      flow_rate_lpm,
      calculated_kwh,
      gas_m3,
      EXTRACT(EPOCH FROM (NOW() - time)) as seconds_ago
    FROM sensor_readings
    WHERE device_id = $1
    ORDER BY time DESC
    LIMIT 10`,
    [deviceId]
  );

  // Estatísticas gerais
  const statsResult = await pool.query(
    `SELECT 
      COUNT(*) as total_count,
      MIN(time) as first_reading,
      MAX(time) as last_reading,
      COUNT(CASE WHEN calculated_kwh > 0 THEN 1 END) as readings_with_energy,
      COUNT(CASE WHEN gas_m3 > 0 THEN 1 END) as readings_with_gas,
      SUM(calculated_kwh) as total_energy,
      SUM(gas_m3) as total_gas
    FROM sensor_readings
    WHERE device_id = $1`,
    [deviceId]
  );

  // Estatísticas de hoje (usando date cast para garantir comparação correta)
  const todayResult = await pool.query(
    `SELECT 
      COUNT(*) as today_count,
      SUM(calculated_kwh) as today_energy,
      SUM(gas_m3) as today_gas,
      MIN(time) as first_today,
      MAX(time) as last_today,
      CURRENT_DATE as current_date,
      CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo' as server_time_br
    FROM sensor_readings
    WHERE device_id = $1
      AND time::date = CURRENT_DATE`,
    [deviceId]
  );

  res.status(200).json({
    deviceId,
    latestReadings: result.rows,
    overallStats: statsResult.rows[0],
    todayStats: todayResult.rows[0],
    serverTime: new Date().toISOString(),
  });
});

/**
 * Verifica a estrutura da tabela sensor_readings
 */
export const checkTableStructure = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;

  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  // Verificar colunas da tabela
  const columnsResult = await pool.query(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'sensor_readings'
    ORDER BY ordinal_position
  `);

  // Verificar se há dados
  const countResult = await pool.query(`
    SELECT COUNT(*) as total FROM sensor_readings
  `);

  // Verificar dispositivos
  const devicesResult = await pool.query(`
    SELECT id, device_uuid, name FROM devices
  `);

  res.status(200).json({
    tableColumns: columnsResult.rows,
    totalReadings: countResult.rows[0].total,
    devices: devicesResult.rows,
  });
});
