/**
 * Serviço de Banco de Dados
 * 
 * Gerencia operações de persistência de dados de telemetria e alertas.
 * Implementa lógica de acumulação diária para métricas que precisam
 * ser somadas ao longo do dia (energia e gás).
 * 
 * Todas as operações usam connection pooling e prepared statements
 * para segurança e performance.
 */

import pool from '../config/supabaseClient';

interface TelemetryData {
  temperature_ida?: number;
  temperature_retorno?: number;
  flow_rate_lpm?: number;
  calculated_kwh?: number;
  gas_m3?: number;
}

/**
 * Salva dados de telemetria no banco de dados
 * 
 * Processo:
 * 1. Busca device_id pelo device_uuid
 * 2. Calcula valores acumulados diários (energia e gás)
 * 3. Insere nova leitura com valores acumulados
 * 
 * Os valores acumulados são calculados somando o valor atual
 * aos valores já acumulados no dia, permitindo rastreamento
 * de consumo total diário.
 * 
 * @param device_uuid - UUID único do dispositivo
 * @param parsedData - Dados de telemetria recebidos do dispositivo
 * @returns true se salvou com sucesso, false caso contrário
 */
export const saveTelemetryData = async (device_uuid: string, parsedData: TelemetryData): Promise<boolean> => {
  const client = await pool.connect();
  
  try {
    // Buscar device_id pelo device_uuid
    const deviceResult = await client.query(
      'SELECT id FROM devices WHERE device_uuid = $1',
      [device_uuid]
    );

    if (deviceResult.rows.length === 0) {
      console.error(`Dispositivo não encontrado: ${device_uuid}`);
      return false;
    }

    const deviceId = deviceResult.rows[0].id;

    /**
     * Cálculo de valores acumulados diários
     * 
     * Energia e gás são métricas que precisam ser somadas ao longo do dia.
     * Buscamos a última leitura do dia atual e somamos os valores acumulados
     * ao valor atual para manter o total diário correto.
     */
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Início do dia (00:00:00)
    
    // Buscar configurações do dispositivo para calcular gás
    const configResult = await client.query(
      'SELECT efficiency, calorific_value FROM device_configs WHERE device_id = $1',
      [deviceId]
    );

    const efficiency = configResult.rows[0]?.efficiency || 0.85;
    const calorificValue = configResult.rows[0]?.calorific_value || 10.0;

    // Calcular gás baseado na energia recebida
    // Fórmula: gás (m³) = energia (kWh) / (eficiência × valor_calorífico)
    const gas_m3_calculated = (parsedData.calculated_kwh || 0) / (efficiency * calorificValue);
    
    // Buscar última leitura do dia para obter valores já acumulados
    const lastReadingResult = await client.query(
      `SELECT energy_daily, gas_daily 
       FROM sensor_readings 
       WHERE device_id = $1 
         AND time >= $2 
       ORDER BY time DESC 
       LIMIT 1`,
      [deviceId, today]
    );

    // Inicializar com valores atuais
    let energyDaily = parsedData.calculated_kwh || 0;
    let gasDaily = gas_m3_calculated;

    // Se já existem leituras no dia, somar aos valores acumulados
    if (lastReadingResult.rows.length > 0) {
      energyDaily += lastReadingResult.rows[0].energy_daily || 0;
      gasDaily += lastReadingResult.rows[0].gas_daily || 0;
    }

    // Inserir leitura do sensor com valores diários acumulados
    await client.query(
      `INSERT INTO sensor_readings 
       (time, device_id, temperature_ida, temperature_retorno, flow_rate_lpm, calculated_kwh, gas_m3, energy_daily, gas_daily)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        new Date(),
        deviceId,
        parsedData.temperature_ida,
        parsedData.temperature_retorno,
        parsedData.flow_rate_lpm,
        parsedData.calculated_kwh,
        gas_m3_calculated,
        energyDaily,
        gasDaily
      ]
    );

    console.log(`✅ Telemetria salva: ${device_uuid}`);
    console.log(`   📊 Energia: ${(parsedData.calculated_kwh || 0).toFixed(4)} kWh`);
    console.log(`   ⛽ Gás calculado: ${gas_m3_calculated.toFixed(6)} m³ (eficiência: ${(efficiency * 100).toFixed(0)}%, valor calorífico: ${calorificValue} kWh/m³)`);
    console.log(`   📈 Acumulado hoje - Energia: ${energyDaily.toFixed(2)} kWh | Gás: ${gasDaily.toFixed(4)} m³`);
    return true;
  } catch (error) {
    console.error('Erro ao salvar telemetria:', error);
    return false;
  } finally {
    client.release();
  }
};

interface AlertData {
  type: string;
  severity: string;
  message: string;
  value?: number;
  threshold?: number;
  timestamp: string;
}

export const saveAlert = async (device_uuid: string, alertData: AlertData): Promise<boolean> => {
  const client = await pool.connect();
  
  try {
    // Buscar device_id pelo device_uuid
    const deviceResult = await client.query(
      'SELECT id FROM devices WHERE device_uuid = $1',
      [device_uuid]
    );

    if (deviceResult.rows.length === 0) {
      console.error(`Dispositivo não encontrado: ${device_uuid}`);
      return false;
    }

    const deviceId = deviceResult.rows[0].id;

    // 🔒 SEGURANÇA: DDL removido - deve estar em migrations
    // A tabela alerts deve ser criada via migration, não em runtime

    // Inserir alarme
    await client.query(
      `INSERT INTO alerts (device_id, type, severity, message, value, threshold, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        deviceId,
        alertData.type,
        alertData.severity,
        alertData.message,
        alertData.value || null,
        alertData.threshold || null,
        alertData.timestamp
      ]
    );

    console.log(`🚨 Alarme salvo: [${alertData.severity.toUpperCase()}] ${alertData.type}`);
    return true;
  } catch (error) {
    console.error('Erro ao salvar alarme:', error);
    return false;
  } finally {
    client.release();
  }
};

export const updateDeviceHeartbeat = async (device_uuid: string): Promise<boolean> => {
  const client = await pool.connect();
  
  try {
    // 🔒 SEGURANÇA: DDL removido - deve estar em migrations
    // A tabela device_heartbeat deve ser criada via migration, não em runtime

    // Atualizar ou inserir heartbeat
    await client.query(`
      INSERT INTO device_heartbeat (device_uuid, last_seen, status)
      VALUES ($1, NOW(), 'online')
      ON CONFLICT (device_uuid)
      DO UPDATE SET
        last_seen = NOW(),
        status = 'online',
        updated_at = NOW()
    `, [device_uuid]);

    return true;
  } catch (error) {
    console.error('Erro ao atualizar heartbeat:', error);
    return false;
  } finally {
    client.release();
  }
};
