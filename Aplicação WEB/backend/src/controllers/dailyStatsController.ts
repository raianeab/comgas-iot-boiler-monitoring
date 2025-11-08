import { Request, Response } from 'express';
import pool from '../config/supabaseClient';

export const getDailyStats = async (req: Request, res: Response) => {
  try {
    const { date } = req.query;
    const userId = (req as any).user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Usuário não autenticado' });
    }

    // Usar data fornecida ou hoje
    const targetDate = date ? new Date(date as string) : new Date();
    const dateStr = targetDate.toISOString().split('T')[0];

    console.log('📊 Buscando estatísticas do dia:', dateStr);

    // Buscar device_id do usuário
    const userResult = await pool.query(
      'SELECT can_access_device_id FROM user_profiles WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    let deviceId = userResult.rows[0].can_access_device_id;

    // Se não tem device específico, usar o primeiro
    if (!deviceId) {
      const deviceResult = await pool.query('SELECT id FROM devices LIMIT 1');
      if (deviceResult.rows.length === 0) {
        return res.status(404).json({ error: 'Nenhum dispositivo encontrado' });
      }
      deviceId = deviceResult.rows[0].id;
    }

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

    console.log('✅ Estatísticas encontradas:', {
      readings: stats.total_readings,
      energy: stats.total_energy_kwh,
      gas: stats.total_gas_m3,
      gasType: typeof stats.total_gas_m3,
      gasIsNull: stats.total_gas_m3 === null
    });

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

  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas diárias:', error);
    res.status(500).json({ error: 'Erro ao buscar estatísticas' });
  }
};
