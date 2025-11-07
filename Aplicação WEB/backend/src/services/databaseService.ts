import pool from '../config/supabaseClient';

interface TelemetryData {
  temperature_ida?: number;
  temperature_retorno?: number;
  flow_rate_lpm?: number;
  calculated_kwh?: number;
  gas_m3?: number;
}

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

    // Adicionar coluna gas_m3 se não existir
    try {
      await client.query(`
        ALTER TABLE sensor_readings 
        ADD COLUMN IF NOT EXISTS gas_m3 REAL
      `);
    } catch (error) {
      // Coluna já existe, continuar
    }

    // Inserir leitura do sensor
    await client.query(
      `INSERT INTO sensor_readings (time, device_id, temperature_ida, temperature_retorno, flow_rate_lpm, calculated_kwh, gas_m3)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        new Date(),
        deviceId,
        parsedData.temperature_ida,
        parsedData.temperature_retorno,
        parsedData.flow_rate_lpm,
        parsedData.calculated_kwh,
        parsedData.gas_m3
      ]
    );

    console.log(`Telemetria salva com sucesso para dispositivo ${device_uuid}`);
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

    // Verificar se a tabela de alertas existe, se não, criar
    await client.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id SERIAL PRIMARY KEY,
        device_id INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
        type VARCHAR(100) NOT NULL,
        severity VARCHAR(20) NOT NULL,
        message TEXT NOT NULL,
        value REAL,
        threshold REAL,
        timestamp TIMESTAMPTZ NOT NULL,
        acknowledged BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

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
    // Criar tabela de heartbeat se não existir
    await client.query(`
      CREATE TABLE IF NOT EXISTS device_heartbeat (
        device_uuid UUID PRIMARY KEY,
        last_seen TIMESTAMPTZ NOT NULL,
        status VARCHAR(20) DEFAULT 'online',
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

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
