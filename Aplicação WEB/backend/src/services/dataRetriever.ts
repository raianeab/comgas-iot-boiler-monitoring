import pool from '../config/supabaseClient';

/**
 * Busca informações completas do dispositivo
 */
export async function getDeviceInfo(userId: string, deviceId?: number): Promise<string> {
  try {
    let query = `
      SELECT 
        d.id,
        d.device_uuid,
        d.name,
        d.location,
        d.created_at,
        dc.efficiency,
        dc.calorific_value,
        dc.reading_interval_sec,
        dc.sending_interval_sec,
        dc.updated_at as config_updated_at
      FROM devices d
      LEFT JOIN device_configs dc ON d.id = dc.device_id`;
    const params: any[] = [];
    if (deviceId) {
      query += ` WHERE d.id = $1`;
      params.push(deviceId);
    }
    query += ` ORDER BY d.created_at DESC LIMIT 1`;

    const result = await pool.query(query, params);
    
    if (result.rows.length === 0) {
      return 'Nenhum dispositivo encontrado.';
    }

    const device = result.rows[0];
    
    // Verificar se há configurações (pode ser null devido ao LEFT JOIN)
    const hasConfig = device.efficiency !== null && device.efficiency !== undefined;
    
    let configSection = '';
    if (hasConfig) {
      configSection = `
CONFIGURAÇÕES DO DISPOSITIVO:
- Eficiência: ${(device.efficiency * 100).toFixed(1)}%
- Valor Calorífico: ${device.calorific_value || 'N/A'} kWh/m³
- Intervalo de Leitura: ${device.reading_interval_sec || 'N/A'} segundos
- Intervalo de Envio: ${device.sending_interval_sec || 'N/A'} segundos
- Última Atualização: ${device.config_updated_at ? new Date(device.config_updated_at).toLocaleString('pt-BR') : 'N/A'}`;
    } else {
      configSection = `
CONFIGURAÇÕES DO DISPOSITIVO:
⚠️ Configurações não encontradas. O dispositivo pode não ter sido configurado ainda.`;
    }
    
    return `
INFORMAÇÕES DO DISPOSITIVO:
- ID: ${device.id}
- UUID: ${device.device_uuid}
- Nome: ${device.name || 'Não definido'}
- Localização: ${device.location || 'Não definida'}
- Registrado em: ${new Date(device.created_at).toLocaleString('pt-BR')}
${configSection}
`;
  } catch (error) {
    console.error('Erro ao buscar informações do dispositivo:', error);
    return 'Erro ao recuperar informações do dispositivo.';
  }
}

/**
 * Busca estatísticas gerais do sistema
 */
export async function getSystemStats(userId: string, deviceId?: number): Promise<string> {
  try {
    let query = `
      SELECT 
        COUNT(*) as total_readings,
        MIN(time) as first_reading,
        MAX(time) as last_reading,
        AVG(temperature_ida) as avg_temp_ida,
        AVG(temperature_retorno) as avg_temp_retorno,
        AVG(flow_rate_lpm) as avg_flow,
        SUM(calculated_kwh) as total_kwh,
        MAX(temperature_ida) as max_temp_ida,
        MIN(temperature_ida) as min_temp_ida
      FROM sensor_readings`;
    const params: any[] = [];
    if (deviceId) {
      query += ` WHERE device_id = $1`;
      params.push(deviceId);
    }

    const result = await pool.query(query, params);
    const stats = result.rows[0];

    if (!stats || stats.total_readings === '0') {
      return 'Nenhuma estatística disponível.';
    }

    return `
ESTATÍSTICAS GERAIS DO SISTEMA:
- Total de leituras registradas: ${stats.total_readings}
- Primeira leitura: ${new Date(stats.first_reading).toLocaleString('pt-BR')}
- Última leitura: ${new Date(stats.last_reading).toLocaleString('pt-BR')}
- Temperatura média de ida: ${parseFloat(stats.avg_temp_ida).toFixed(2)} °C
- Temperatura média de retorno: ${parseFloat(stats.avg_temp_retorno).toFixed(2)} °C
- Vazão média: ${parseFloat(stats.avg_flow).toFixed(2)} L/min
- Energia total acumulada: ${parseFloat(stats.total_kwh).toFixed(2)} kWh
- Temperatura máxima registrada: ${parseFloat(stats.max_temp_ida).toFixed(2)} °C
- Temperatura mínima registrada: ${parseFloat(stats.min_temp_ida).toFixed(2)} °C
`;
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    return 'Erro ao recuperar estatísticas do sistema.';
  }
}

/**
 * Busca dados de consumo do dispositivo (MVP - sem filtro de usuário)
 */
export async function getUserConsumptionData(
  userId: string,
  days: number = 7,
  deviceId?: number
): Promise<string> {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // 1. Buscar última leitura (para status atual)
    let latestQuery = `
      SELECT 
        time,
        calculated_kwh as kwh,
        temperature_ida as temp_ida,
        temperature_retorno as temp_retorno,
        flow_rate_lpm as vazao
      FROM sensor_readings`;
    const latestParams: any[] = [];
    if (deviceId) {
      latestQuery += ` WHERE device_id = $1`;
      latestParams.push(deviceId);
    }
    latestQuery += ` ORDER BY time DESC LIMIT 1`;
    const latestResult = await pool.query(latestQuery, latestParams);
    const latest = latestResult.rows[0];

    // 2. Buscar dados do período atual - OTIMIZADO: usar agregações em vez de trazer todas as linhas
    let currentQuery = `
      SELECT 
        COUNT(*) as total_readings,
        SUM(sr.calculated_kwh) as total_kwh,
        SUM(COALESCE(sr.gas_m3, 0)) as total_m3,
        AVG(sr.temperature_ida) as avg_temp_ida,
        AVG(sr.temperature_retorno) as avg_temp_retorno,
        AVG(sr.flow_rate_lpm) as avg_vazao,
        MAX(sr.calculated_kwh) as max_kwh,
        MIN(sr.calculated_kwh) as min_kwh,
        MAX(sr.time) as last_reading_time
      FROM sensor_readings sr
      WHERE sr.time >= $1`;
    const currentParams: any[] = [startDate.toISOString()];
    if (deviceId) {
      currentQuery += ` AND sr.device_id = $2`;
      currentParams.push(deviceId);
    }
    const currentResult = await pool.query(currentQuery, currentParams);
    
    if (!currentResult.rows[0] || currentResult.rows[0].total_readings === '0') {
      return 'Nenhum dado de consumo encontrado para este período.';
    }
    
    const stats = currentResult.rows[0];

    // 3. Buscar dados do período anterior (para comparação)
    const prevStartDate = new Date();
    prevStartDate.setDate(prevStartDate.getDate() - (days * 2));
    const prevEndDate = new Date();
    prevEndDate.setDate(prevEndDate.getDate() - days);

    let prevQuery = `
      SELECT 
        SUM(calculated_kwh) as total_kwh
      FROM sensor_readings
      WHERE time >= $1 AND time < $2`;
    const prevParams: any[] = [prevStartDate.toISOString(), prevEndDate.toISOString()];
    if (deviceId) {
      prevQuery += ` AND device_id = $3`;
      prevParams.push(deviceId);
    }
    const prevResult = await pool.query(prevQuery, prevParams);
    const prevTotal = parseFloat(prevResult.rows[0]?.total_kwh || 0);

    // Usar dados agregados (muito mais rápido que calcular no JS)
    const totalKwh = parseFloat(stats.total_kwh || 0);
    const totalM3 = parseFloat(stats.total_m3 || 0);
    const avgTempIda = parseFloat(stats.avg_temp_ida || 0);
    const avgTempRetorno = parseFloat(stats.avg_temp_retorno || 0);
    const avgVazao = parseFloat(stats.avg_vazao || 0);
    const maxKwh = parseFloat(stats.max_kwh || 0);
    const minKwh = parseFloat(stats.min_kwh || 0);
    const totalReadings = parseInt(stats.total_readings || 0);

    // Calcular variação
    const variation = prevTotal > 0 ? ((totalKwh - prevTotal) / prevTotal * 100).toFixed(1) : 'N/A';

    // Formatar contexto para o LLM
    const context = `
ÚLTIMA LEITURA (Status Atual):
- Data/Hora: ${new Date(latest.time).toLocaleString('pt-BR')}
- Temperatura de ida ATUAL: ${latest.temp_ida.toFixed(2)} °C
- Temperatura de retorno ATUAL: ${latest.temp_retorno.toFixed(2)} °C
- Vazão ATUAL: ${latest.vazao.toFixed(2)} L/min
- Energia ATUAL: ${latest.kwh.toFixed(2)} kWh

DADOS DO PERÍODO (Últimos ${days} dias):
- Total de leituras: ${totalReadings} leituras
- Energia térmica total: ${totalKwh.toFixed(2)} kWh
- **GÁS TOTAL CONSUMIDO: ${totalM3.toFixed(4)} m³** ⚠️ USE ESTE VALOR!
- Temperatura média de ida: ${avgTempIda.toFixed(2)} °C
- Temperatura média de retorno: ${avgTempRetorno.toFixed(2)} °C
- Vazão média: ${avgVazao.toFixed(2)} L/min
- Pico de energia: ${maxKwh.toFixed(2)} kWh
- Menor energia: ${minKwh.toFixed(2)} kWh

COMPARAÇÃO COM PERÍODO ANTERIOR:
- Período anterior (${days} dias antes): ${prevTotal.toFixed(2)} kWh
- Período atual: ${totalKwh.toFixed(2)} kWh
- Variação: ${variation !== 'N/A' ? (parseFloat(variation) > 0 ? '+' : '') + variation + '%' : 'N/A'}
- Tendência: ${variation !== 'N/A' ? (parseFloat(variation) > 0 ? 'AUMENTO' : 'DIMINUIÇÃO') : 'N/A'}

Período: ${startDate.toLocaleDateString('pt-BR')} até ${new Date().toLocaleDateString('pt-BR')}
`;

    return context;
  } catch (error) {
    console.error('Erro ao buscar dados de consumo:', error);
    return 'Erro ao recuperar dados de consumo. Verifique se o banco de dados está acessível.';
  }
}

/**
 * Busca alertas (MVP - sem filtro de usuário)
 */
export async function getUserAlerts(
  userId: string,
  days: number = 7,
  deviceId?: number
): Promise<string> {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    let query = `
      SELECT 
        a.timestamp,
        a.message,
        a.severity,
        ar.metric
      FROM alerts a
      INNER JOIN alert_rules ar ON a.rule_id = ar.id
      WHERE a.timestamp >= $1`;
    const params: any[] = [startDate.toISOString()];
    if (deviceId) {
      query += ` AND ar.device_id = $2`;
      params.push(deviceId);
    }
    query += ` ORDER BY a.timestamp DESC LIMIT 20`;

    const result = await pool.query(query, params);
    
    if (result.rows.length === 0) {
      return 'Nenhum alerta registrado no período.';
    }

    let context = `\nALERTAS RECENTES (${result.rows.length} alertas):\n`;
    result.rows.forEach((alert, index) => {
      const date = new Date(alert.timestamp).toLocaleString('pt-BR');
      context += `${index + 1}. [${alert.severity}] ${alert.message} - ${date}\n`;
    });

    return context;
  } catch (error) {
    console.error('Erro ao buscar alertas:', error);
    return 'Nenhum alerta encontrado.';
  }
}

/**
 * Busca dados detalhados por hora do dia
 */
export async function getHourlyData(userId: string, days: number = 1, deviceId?: number): Promise<string> {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    let query = `
      SELECT 
        EXTRACT(HOUR FROM time) as hour,
        AVG(calculated_kwh) as avg_kwh,
        AVG(temperature_ida) as avg_temp_ida,
        AVG(flow_rate_lpm) as avg_flow,
        COUNT(*) as readings_count
      FROM sensor_readings
      WHERE time >= $1`;
    const params: any[] = [startDate.toISOString()];
    if (deviceId) {
      query += ` AND device_id = $2`;
      params.push(deviceId);
    }
    query += ` GROUP BY EXTRACT(HOUR FROM time) ORDER BY hour`;

    const result = await pool.query(query, params);
    
    if (result.rows.length === 0) {
      return 'Nenhum dado horário disponível.';
    }

    let context = `\nDADOS POR HORA (Últimas ${days * 24} horas):\n`;
    result.rows.forEach(row => {
      context += `- ${row.hour}h: ${parseFloat(row.avg_kwh).toFixed(2)} kWh, Temp: ${parseFloat(row.avg_temp_ida).toFixed(1)}°C, Vazão: ${parseFloat(row.avg_flow).toFixed(1)} L/min (${row.readings_count} leituras)\n`;
    });

    return context;
  } catch (error) {
    console.error('Erro ao buscar dados horários:', error);
    return '';
  }
}

/**
 * Busca picos de consumo
 */
export async function getPeakConsumption(userId: string, days: number = 30, deviceId?: number): Promise<string> {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    let query = `
      SELECT 
        time,
        calculated_kwh as kwh,
        COALESCE(gas_m3, 0) as gas_m3,
        temperature_ida,
        temperature_retorno,
        flow_rate_lpm
      FROM sensor_readings
      WHERE time >= $1`;
    const params: any[] = [startDate.toISOString()];
    if (deviceId) {
      query += ` AND device_id = $2`;
      params.push(deviceId);
    }
    query += ` ORDER BY calculated_kwh DESC LIMIT 5`;

    const result = await pool.query(query, params);
    
    if (result.rows.length === 0) {
      return '';
    }

    let context = `\nPICOS DE CONSUMO (Top 5 nos últimos ${days} dias):\n`;
    result.rows.forEach((row, index) => {
      context += `${index + 1}. ${new Date(row.time).toLocaleString('pt-BR')}: ${parseFloat(row.kwh).toFixed(2)} kWh | ${parseFloat(row.gas_m3).toFixed(4)} m³ de gás (Temp: ${parseFloat(row.temperature_ida).toFixed(1)}°C, Vazão: ${parseFloat(row.flow_rate_lpm).toFixed(1)} L/min)\n`;
    });

    return context;
  } catch (error) {
    console.error('Erro ao buscar picos:', error);
    return '';
  }
}

/**
 * Busca dados agregados por dia
 */
export async function getDailyData(userId: string, days: number = 30, deviceId?: number): Promise<string> {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    let query = `
      SELECT 
        DATE(time) as date,
        SUM(calculated_kwh) as total_kwh,
        SUM(COALESCE(gas_m3, 0)) as total_gas_m3,
        AVG(temperature_ida) as avg_temp_ida,
        AVG(temperature_retorno) as avg_temp_retorno,
        AVG(flow_rate_lpm) as avg_flow,
        COUNT(*) as readings_count
      FROM sensor_readings
      WHERE time >= $1`;
    const params: any[] = [startDate.toISOString()];
    if (deviceId) {
      query += ` AND device_id = $2`;
      params.push(deviceId);
    }
    query += ` GROUP BY DATE(time) ORDER BY date DESC LIMIT 10`;

    const result = await pool.query(query, params);
    
    if (result.rows.length === 0) {
      return '';
    }

    let context = `\nCONSUMO DIÁRIO (Últimos ${Math.min(10, days)} dias):\n`;
    result.rows.forEach(row => {
      const date = new Date(row.date).toLocaleDateString('pt-BR');
      context += `- ${date}: ${parseFloat(row.total_kwh).toFixed(2)} kWh | ${parseFloat(row.total_gas_m3).toFixed(4)} m³ de gás, Temp Média: ${parseFloat(row.avg_temp_ida).toFixed(1)}°C, ${row.readings_count} leituras\n`;
    });

    return context;
  } catch (error) {
    console.error('Erro ao buscar dados diários:', error);
    return '';
  }
}

/**
 * Busca informações de usuários (sem senhas)
 */
export async function getUsersInfo(userId: string): Promise<string> {
  try {
    const query = `
      SELECT 
        id,
        email,
        full_name,
        role,
        can_access_device_id,
        created_at
      FROM user_profiles
      ORDER BY created_at DESC
    `;

    const result = await pool.query(query);
    
    if (result.rows.length === 0) {
      return '';
    }

    let context = `\nUSUÁRIOS DO SISTEMA (${result.rows.length} usuários):\n`;
    result.rows.forEach((user, index) => {
      context += `${index + 1}. ${user.full_name || user.email} (${user.role}) - Criado em ${new Date(user.created_at).toLocaleDateString('pt-BR')}\n`;
    });

    return context;
  } catch (error) {
    console.error('Erro ao buscar usuários:', error);
    return '';
  }
}

/**
 * Detecta o período mencionado na pergunta
 */
export function detectPeriod(question: string): number {
  const questionLower = question.toLowerCase();
  
  if (questionLower.includes('hoje') || questionLower.includes('24 horas')) {
    return 1;
  } else if (questionLower.includes('ontem')) {
    return 2;
  } else if (questionLower.includes('semana') || questionLower.includes('7 dias')) {
    return 7;
  } else if (questionLower.includes('mês') || questionLower.includes('30 dias')) {
    return 30;
  }
  
  // Padrão: 7 dias
  return 7;
}
