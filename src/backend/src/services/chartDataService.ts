import pool from '../config/supabaseClient';

export interface ChartData {
  type: 'chart';
  chartType: 'line' | 'bar' | 'pie' | 'area';
  title: string;
  data: {
    labels: string[];
    datasets: {
      label: string;
      data: number[];
      borderColor?: string;
      backgroundColor?: string | string[];
      fill?: boolean;
    }[];
  };
  message: string;
}

/**
 * Gera dados de gráfico de temperatura (últimos 7 dias)
 */
export async function generateTemperatureChart(deviceId: number): Promise<ChartData> {
  const result = await pool.query(`
    SELECT 
      DATE(time) as date,
      AVG(temperature_ida) as avg_temp_ida,
      AVG(temperature_retorno) as avg_temp_retorno
    FROM sensor_readings
    WHERE device_id = $1 
      AND time >= NOW() - INTERVAL '7 days'
    GROUP BY DATE(time)
    ORDER BY date
  `, [deviceId]);

  const labels = result.rows.map(r => new Date(r.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
  const tempIda = result.rows.map(r => Math.round(parseFloat(r.avg_temp_ida) * 10) / 10);
  const tempRetorno = result.rows.map(r => Math.round(parseFloat(r.avg_temp_retorno) * 10) / 10);

  return {
    type: 'chart',
    chartType: 'line',
    title: 'Temperatura - Últimos 7 Dias',
    data: {
      labels,
      datasets: [
        {
          label: 'Temperatura de Ida',
          data: tempIda,
          borderColor: 'rgb(255, 99, 132)',
          backgroundColor: 'rgba(255, 99, 132, 0.1)',
          fill: true,
        },
        {
          label: 'Temperatura de Retorno',
          data: tempRetorno,
          borderColor: 'rgb(54, 162, 235)',
          backgroundColor: 'rgba(54, 162, 235, 0.1)',
          fill: true,
        }
      ]
    },
    message: `Gráfico de temperatura dos últimos 7 dias. Temperatura de ida média: ${(tempIda.reduce((a, b) => a + b, 0) / tempIda.length).toFixed(1)}°C`
  };
}

/**
 * Gera dados de gráfico de consumo (últimos 7 dias)
 */
export async function generateConsumptionChart(deviceId: number): Promise<ChartData> {
  const result = await pool.query(`
    SELECT 
      DATE(time) as date,
      SUM(calculated_kwh) as total_energy,
      SUM(gas_m3) as total_gas
    FROM sensor_readings
    WHERE device_id = $1 
      AND time >= NOW() - INTERVAL '7 days'
    GROUP BY DATE(time)
    ORDER BY date
  `, [deviceId]);

  const labels = result.rows.map(r => new Date(r.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
  const energy = result.rows.map(r => Math.round(parseFloat(r.total_energy || 0) * 10) / 10);
  const gas = result.rows.map(r => Math.round(parseFloat(r.total_gas || 0) * 10) / 10);

  return {
    type: 'chart',
    chartType: 'bar',
    title: 'Consumo - Últimos 7 Dias',
    data: {
      labels,
      datasets: [
        {
          label: 'Energia (kWh)',
          data: energy,
          backgroundColor: 'rgba(75, 192, 192, 0.6)',
        },
        {
          label: 'Gás (m³)',
          data: gas,
          backgroundColor: 'rgba(255, 206, 86, 0.6)',
        }
      ]
    },
    message: `Gráfico de consumo dos últimos 7 dias. Total de energia: ${energy.reduce((a, b) => a + b, 0).toFixed(1)} kWh`
  };
}

/**
 * Gera dados de gráfico de vazão (últimas 24 horas)
 */
export async function generateFlowRateChart(deviceId: number): Promise<ChartData> {
  const result = await pool.query(`
    SELECT 
      EXTRACT(HOUR FROM time) as hour,
      AVG(flow_rate_lpm) as avg_flow
    FROM sensor_readings
    WHERE device_id = $1 
      AND time >= NOW() - INTERVAL '24 hours'
    GROUP BY EXTRACT(HOUR FROM time)
    ORDER BY hour
  `, [deviceId]);

  const labels = result.rows.map(r => `${r.hour}h`);
  const flow = result.rows.map(r => Math.round(parseFloat(r.avg_flow) * 10) / 10);

  return {
    type: 'chart',
    chartType: 'area',
    title: 'Vazão - Últimas 24 Horas',
    data: {
      labels,
      datasets: [
        {
          label: 'Vazão (L/min)',
          data: flow,
          borderColor: 'rgb(153, 102, 255)',
          backgroundColor: 'rgba(153, 102, 255, 0.2)',
          fill: true,
        }
      ]
    },
    message: `Gráfico de vazão das últimas 24 horas. Vazão média: ${(flow.reduce((a, b) => a + b, 0) / flow.length).toFixed(1)} L/min`
  };
}

/**
 * Gera dados de gráfico de alertas por severidade
 */
export async function generateAlertsChart(deviceId: number): Promise<ChartData> {
  const result = await pool.query(`
    SELECT 
      severity,
      COUNT(*) as count
    FROM alerts
    WHERE device_id = $1 
      AND timestamp >= NOW() - INTERVAL '30 days'
    GROUP BY severity
    ORDER BY 
      CASE severity
        WHEN 'critical' THEN 1
        WHEN 'high' THEN 2
        WHEN 'medium' THEN 3
        WHEN 'low' THEN 4
      END
  `, [deviceId]);

  const severityLabels: { [key: string]: string } = {
    'critical': 'Crítico',
    'high': 'Alto',
    'medium': 'Médio',
    'low': 'Baixo'
  };

  const colors: { [key: string]: string } = {
    'critical': 'rgba(255, 99, 132, 0.8)',
    'high': 'rgba(255, 159, 64, 0.8)',
    'medium': 'rgba(255, 205, 86, 0.8)',
    'low': 'rgba(54, 162, 235, 0.8)'
  };

  const labels = result.rows.map(r => severityLabels[r.severity] || r.severity);
  const counts = result.rows.map(r => parseInt(r.count));
  const backgroundColors = result.rows.map(r => colors[r.severity] || colors['low']);

  return {
    type: 'chart',
    chartType: 'pie',
    title: 'Alertas por Severidade - Últimos 30 Dias',
    data: {
      labels,
      datasets: [
        {
          label: 'Quantidade',
          data: counts,
          backgroundColor: backgroundColors,
        }
      ]
    },
    message: `Distribuição de alertas dos últimos 30 dias. Total: ${counts.reduce((a, b) => a + b, 0)} alertas`
  };
}

/**
 * Detecta tipo de gráfico solicitado e retorna dados
 */
export async function detectAndGenerateChart(message: string, deviceId: number): Promise<ChartData | null> {
  const msg = message.toLowerCase();

  // Temperatura
  if ((msg.includes('gráfico') || msg.includes('grafico') || msg.includes('mostre') || msg.includes('plote')) && 
      (msg.includes('temperatura') || msg.includes('temp'))) {
    return await generateTemperatureChart(deviceId);
  }

  // Consumo
  if ((msg.includes('gráfico') || msg.includes('grafico') || msg.includes('mostre') || msg.includes('plote')) && 
      (msg.includes('consumo') || msg.includes('energia') || msg.includes('gás') || msg.includes('gas'))) {
    return await generateConsumptionChart(deviceId);
  }

  // Vazão
  if ((msg.includes('gráfico') || msg.includes('grafico') || msg.includes('mostre') || msg.includes('plote')) && 
      (msg.includes('vazão') || msg.includes('vazao') || msg.includes('fluxo') || msg.includes('flow'))) {
    return await generateFlowRateChart(deviceId);
  }

  // Alertas
  if ((msg.includes('gráfico') || msg.includes('grafico') || msg.includes('mostre') || msg.includes('plote')) && 
      (msg.includes('alerta') || msg.includes('alarme') || msg.includes('severidade'))) {
    return await generateAlertsChart(deviceId);
  }

  return null;
}
