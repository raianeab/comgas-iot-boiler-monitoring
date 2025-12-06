/**
 * Controller de Estatísticas Diárias
 * 
 * Calcula e retorna estatísticas agregadas de um dia específico,
 * incluindo totais de energia, gás, médias de temperatura e vazão.
 * 
 * As estatísticas são calculadas no banco de dados usando funções
 * de agregação SQL para eficiência.
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError } from '../utils/errors';
import { getUserDeviceIdOrDefault } from '../utils/dbHelpers';

/**
 * Obtém estatísticas diárias de um dispositivo
 * 
 * Calcula totais e médias para o dia especificado (ou hoje se não fornecido).
 * Usa timezone de São Paulo (America/Sao_Paulo) para garantir consistência.
 * 
 * @param date - Data no formato ISO (YYYY-MM-DD). Se não fornecido, usa hoje.
 */
export const getDailyStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { date } = req.query;
  const user = req.user;

  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  // Usar data fornecida ou hoje (no timezone local)
  let targetDate: Date;
  if (date) {
    targetDate = new Date(date as string);
  } else {
    // Usar data atual no timezone de São Paulo (UTC-3)
    targetDate = new Date();
  }
  
  const dateStr = targetDate.toISOString().split('T')[0];

  // Buscar device_id usando helper
  const deviceId = await getUserDeviceIdOrDefault(user.userId);

  // Buscar estatísticas do dia atual (desde 00:00:00 até 23:59:59 do dia)
  // Usando CURRENT_DATE para garantir que pega o dia atual no timezone do servidor
  const result = await pool.query(
    `SELECT 
      COUNT(*) as total_readings,
      COALESCE(SUM(calculated_kwh), 0) as total_energy_kwh,
      COALESCE(SUM(gas_m3), 0) as total_gas_m3,
      COALESCE(AVG(temperature_ida), 0) as avg_temp_ida,
      COALESCE(AVG(temperature_retorno), 0) as avg_temp_retorno,
      COALESCE(AVG(flow_rate_lpm), 0) as avg_flow_rate,
      MIN(time) as first_reading,
      MAX(time) as last_reading,
      CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo' as server_time,
      ($2::date)::text as query_date
    FROM sensor_readings
    WHERE device_id = $1 
      AND time::date = $2::date`,
    [deviceId, dateStr]
  );

  const stats = result.rows[0];

  // Log para debug com mais informações
  console.log('📊 Daily Stats Query:', {
    deviceId,
    requestedDate: dateStr,
    queryDate: stats.query_date,
    serverTime: stats.server_time,
    totalReadings: stats.total_readings,
    totalEnergyKwh: stats.total_energy_kwh,
    totalGasM3: stats.total_gas_m3,
    firstReading: stats.first_reading,
    lastReading: stats.last_reading,
  });

  res.status(200).json({
    date: dateStr,
    serverTime: stats.server_time,
    stats: {
      totalReadings: Number.parseInt(stats.total_readings) || 0,
      totalEnergyKwh: Number.parseFloat(stats.total_energy_kwh) || 0,
      totalGasM3: Number.parseFloat(stats.total_gas_m3) || 0,
      avgTempIda: Number.parseFloat(stats.avg_temp_ida) || 0,
      avgTempRetorno: Number.parseFloat(stats.avg_temp_retorno) || 0,
      avgFlowRate: Number.parseFloat(stats.avg_flow_rate) || 0,
      firstReading: stats.first_reading,
      lastReading: stats.last_reading,
    }
  });
});
