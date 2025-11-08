import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError } from '../utils/errors';
import { getUserDeviceIdOrDefault } from '../utils/dbHelpers';

export const getDailyStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { date } = req.query;
  const user = req.user;

  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  // Usar data fornecida ou hoje
  const targetDate = date ? new Date(date as string) : new Date();
  const dateStr = targetDate.toISOString().split('T')[0];

  // Buscar device_id usando helper
  const deviceId = await getUserDeviceIdOrDefault(user.userId);

    // Buscar estatísticas do dia
    const result = await pool.query(
      `SELECT 
        COUNT(*) as total_readings,
        SUM(calculated_kwh) as total_energy_kwh,
        SUM(gas_m3) as total_gas_m3,
        AVG(temperature_ida) as avg_temp_ida,
        AVG(temperature_retorno) as avg_temp_retorno,
        AVG(flow_rate_lpm) as avg_flow_rate,
        MIN(time) as first_reading,
        MAX(time) as last_reading
      FROM sensor_readings
      WHERE device_id = $1 
        AND time >= $2::date 
        AND time < ($2::date + INTERVAL '1 day')`,
      [deviceId, dateStr]
    );

  const stats = result.rows[0];

  res.status(200).json({
    date: dateStr,
    stats: {
      totalReadings: parseInt(stats.total_readings) || 0,
      totalEnergyKwh: parseFloat(stats.total_energy_kwh) || 0,
      totalGasM3: parseFloat(stats.total_gas_m3) || 0,
      avgTempIda: parseFloat(stats.avg_temp_ida) || 0,
      avgTempRetorno: parseFloat(stats.avg_temp_retorno) || 0,
      avgFlowRate: parseFloat(stats.avg_flow_rate) || 0,
      firstReading: stats.first_reading,
      lastReading: stats.last_reading,
    }
  });
});
