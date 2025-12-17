/**
 * Controller de Estimativa Mensal
 * 
 * Calcula estimativa de custo mensal baseada nos custos dos dias anteriores do mês atual.
 * Usa média dos dias já decorridos para projetar o custo total do mês.
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError } from '../utils/errors';
import { getUserDeviceIdOrDefault } from '../utils/dbHelpers';

/**
 * Calcula estimativa mensal de custo
 * 
 * Processo:
 * 1. Busca custos diários dos dias já decorridos do mês atual
 * 2. Calcula média diária
 * 3. Projeta custo total do mês multiplicando pela quantidade de dias do mês
 * 4. Retorna também custo acumulado até o momento
 */
export const getMonthlyEstimate = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;
  
  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  const deviceId = await getUserDeviceIdOrDefault(user.userId);

  // Buscar configuração de preço do gás
  const priceResult = await pool.query(
    `SELECT gas_price_per_m3
     FROM price_config
     WHERE device_id = $1`,
    [deviceId]
  );

  // Valor padrão se não houver configuração
  const gasPrice = priceResult.rows.length > 0 
    ? parseFloat(priceResult.rows[0].gas_price_per_m3) || 5.0
    : 5.0;

  // Data atual
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // getMonth() retorna 0-11
  const currentDay = now.getDate();
  
  // Primeiro dia do mês
  const firstDayOfMonth = new Date(currentYear, currentMonth - 1, 1);
  const firstDayStr = firstDayOfMonth.toISOString().split('T')[0];
  
  // Último dia do mês
  const lastDayOfMonth = new Date(currentYear, currentMonth, 0);
  const totalDaysInMonth = lastDayOfMonth.getDate();

  // Buscar estatísticas diárias dos dias já decorridos do mês atual
  const statsResult = await pool.query(
    `SELECT 
      time::date as date,
      SUM(calculated_kwh) as total_energy_kwh,
      SUM(gas_m3) as total_gas_m3
     FROM sensor_readings
     WHERE device_id = $1
       AND time >= $2::date
       AND time < NOW()
     GROUP BY time::date
     ORDER BY time::date ASC`,
    [deviceId, firstDayStr]
  );

  // Calcular custos diários e acumulado
  let totalCost = 0;
  let totalEnergy = 0;
  let totalGas = 0;
  const dailyCosts: Array<{ date: string; cost: number; energy: number; gas: number }> = [];

  statsResult.rows.forEach((row: any) => {
    const energy = parseFloat(row.total_energy_kwh) || 0;
    const gas = parseFloat(row.total_gas_m3) || 0;
    // Custo = consumo de gás × preço do gás
    // A energia é apenas uma métrica derivada, não afeta o custo
    const dailyCost = gas * gasPrice;
    
    totalCost += dailyCost;
    totalEnergy += energy;
    totalGas += gas;
    
    dailyCosts.push({
      date: row.date,
      cost: dailyCost,
      energy,
      gas,
    });
  });

  // Calcular média diária (apenas dos dias com dados)
  const daysWithData = dailyCosts.length;
  const averageDailyCost = daysWithData > 0 ? totalCost / daysWithData : 0;

  // Estimar custo total do mês
  // Se ainda não temos dados suficientes (menos de 3 dias), usar uma estimativa conservadora
  let estimatedMonthlyCost = 0;
  if (daysWithData >= 3) {
    // Projetar baseado na média dos dias com dados
    estimatedMonthlyCost = averageDailyCost * totalDaysInMonth;
  } else if (daysWithData > 0) {
    // Se temos poucos dados, usar o custo atual e projetar linearmente
    estimatedMonthlyCost = (totalCost / currentDay) * totalDaysInMonth;
  } else {
    // Sem dados ainda, retornar 0
    estimatedMonthlyCost = 0;
  }

  // Calcular projeção restante do mês
  const remainingDays = totalDaysInMonth - currentDay;
  const projectedRemainingCost = averageDailyCost * remainingDays;

  res.status(200).json({
    currentMonth: currentMonth,
    currentYear: currentYear,
    currentDay: currentDay,
    totalDaysInMonth: totalDaysInMonth,
    daysWithData: daysWithData,
    prices: {
      gasPricePerM3: gasPrice,
    },
    accumulated: {
      cost: totalCost,
      energy: totalEnergy,
      gas: totalGas,
    },
    average: {
      dailyCost: averageDailyCost,
      dailyEnergy: daysWithData > 0 ? totalEnergy / daysWithData : 0,
      dailyGas: daysWithData > 0 ? totalGas / daysWithData : 0,
    },
    projection: {
      monthlyCost: estimatedMonthlyCost,
      remainingCost: projectedRemainingCost,
      remainingDays: remainingDays,
    },
    dailyCosts: dailyCosts.slice(-7), // Últimos 7 dias para gráfico
  });
});

