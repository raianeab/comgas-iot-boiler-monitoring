import pool from '../config/supabaseClient';

interface TelemetryData {
  temperature_ida?: number;
  temperature_retorno?: number;
  flow_rate_lpm?: number;
  calculated_kwh?: number;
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

    // Inserir leitura do sensor
    await client.query(
      `INSERT INTO sensor_readings (time, device_id, temperature_ida, temperature_retorno, flow_rate_lpm, calculated_kwh)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        new Date(),
        deviceId,
        parsedData.temperature_ida,
        parsedData.temperature_retorno,
        parsedData.flow_rate_lpm,
        parsedData.calculated_kwh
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
