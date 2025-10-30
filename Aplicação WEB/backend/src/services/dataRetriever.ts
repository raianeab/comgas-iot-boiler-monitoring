import pool from '../config/supabaseClient';

/**
 * Busca dados de consumo do dispositivo (MVP - sem filtro de usuário)
 */
export async function getUserConsumptionData(
  userId: string,
  days: number = 7
): Promise<string> {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // 1. Buscar última leitura (para status atual)
    const latestQuery = `
      SELECT 
        time,
        calculated_kwh as kwh,
        temperature_ida as temp_ida,
        temperature_retorno as temp_retorno,
        flow_rate_lpm as vazao
      FROM sensor_readings
      ORDER BY time DESC
      LIMIT 1
    `;
    const latestResult = await pool.query(latestQuery);
    const latest = latestResult.rows[0];

    // 2. Buscar dados do período atual
    const currentQuery = `
      SELECT 
        sr.time,
        sr.calculated_kwh as kwh,
        0 as m3,
        sr.temperature_ida as temp_ida,
        sr.temperature_retorno as temp_retorno,
        sr.flow_rate_lpm as vazao
      FROM sensor_readings sr
      WHERE sr.time >= $1
      ORDER BY sr.time DESC
    `;
    const currentResult = await pool.query(currentQuery, [startDate.toISOString()]);
    
    if (currentResult.rows.length === 0) {
      return 'Nenhum dado de consumo encontrado para este período.';
    }

    // 3. Buscar dados do período anterior (para comparação)
    const prevStartDate = new Date();
    prevStartDate.setDate(prevStartDate.getDate() - (days * 2));
    const prevEndDate = new Date();
    prevEndDate.setDate(prevEndDate.getDate() - days);

    const prevQuery = `
      SELECT 
        SUM(calculated_kwh) as total_kwh
      FROM sensor_readings
      WHERE time >= $1 AND time < $2
    `;
    const prevResult = await pool.query(prevQuery, [prevStartDate.toISOString(), prevEndDate.toISOString()]);
    const prevTotal = parseFloat(prevResult.rows[0]?.total_kwh || 0);

    // Calcular estatísticas do período atual
    const totalKwh = currentResult.rows.reduce((sum, r) => sum + (r.kwh || 0), 0);
    const totalM3 = currentResult.rows.reduce((sum, r) => sum + (r.m3 || 0), 0);
    const avgTempIda = currentResult.rows.reduce((sum, r) => sum + (r.temp_ida || 0), 0) / currentResult.rows.length;
    const avgTempRetorno = currentResult.rows.reduce((sum, r) => sum + (r.temp_retorno || 0), 0) / currentResult.rows.length;
    const avgVazao = currentResult.rows.reduce((sum, r) => sum + (r.vazao || 0), 0) / currentResult.rows.length;
    const maxKwh = Math.max(...currentResult.rows.map(r => r.kwh || 0));
    const minKwh = Math.min(...currentResult.rows.map(r => r.kwh || 0));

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
- Total de leituras: ${currentResult.rows.length} leituras
- Energia térmica total: ${totalKwh.toFixed(2)} kWh
- Gás estimado total: ${totalM3.toFixed(4)} m³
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
  days: number = 7
): Promise<string> {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const query = `
      SELECT 
        a.timestamp,
        a.message,
        a.severity,
        ar.metric
      FROM alerts a
      INNER JOIN alert_rules ar ON a.rule_id = ar.id
      WHERE a.timestamp >= $1
      ORDER BY a.timestamp DESC
      LIMIT 20
    `;

    const result = await pool.query(query, [startDate.toISOString()]);
    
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
