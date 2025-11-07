import pool from '../config/supabaseClient';
import mqtt from 'mqtt';

export interface ActionResult {
  success: boolean;
  message: string;
  data?: any;
}

// Cliente MQTT para publicar configurações
const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
let mqttClient: mqtt.MqttClient | null = null;

function getMqttClient(): mqtt.MqttClient {
  if (!mqttClient || !mqttClient.connected) {
    mqttClient = mqtt.connect(MQTT_BROKER_URL);
  }
  return mqttClient;
}

// Criar alarme
export async function createAlertRule(params: {
  name: string;
  metric: string;
  condition: string;
  threshold?: number;
  thresholdMin?: number;
  thresholdMax?: number;
  severity: string;
  deviceId: number;
  notificationEmail?: string;
}): Promise<ActionResult> {
  try {
    const { name, metric, condition, threshold, thresholdMin, thresholdMax, severity, deviceId, notificationEmail } = params;
    
    console.log('📧 Criando alarme com email:', notificationEmail);
    
    // Query com suporte a intervalos e email
    const query = `INSERT INTO alert_rules (device_id, name, metric, condition, threshold_value, threshold_min, threshold_max, severity, notification_email, is_active) 
                   VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true) RETURNING *`;
    
    const result = await pool.query(query, [
      deviceId, 
      name, 
      metric, 
      condition, 
      threshold || null,
      thresholdMin || null,
      thresholdMax || null,
      severity,
      notificationEmail || null
    ]);
    
    const emailMsg = notificationEmail ? ` Notificações serão enviadas para: ${notificationEmail}` : '';
    return { success: true, message: `✅ Alarme criado! ID: ${result.rows[0].id}.${emailMsg}`, data: result.rows[0] };
  } catch (error: any) {
    return { success: false, message: `❌ Erro: ${error.message}` };
  }
}

// Listar alarmes
export async function listAlertRules(): Promise<ActionResult> {
  try {
    const result = await pool.query('SELECT * FROM alert_rules ORDER BY created_at DESC');
    let msg = `📋 **${result.rows.length} alarme(s):**\n\n`;
    result.rows.forEach((a, i) => {
      msg += `**${i + 1}. ID ${a.id}** ${a.is_active ? '✅' : '⏸️'}\n`;
      msg += `   ${a.metric} ${a.condition} ${a.threshold} (${a.severity})\n\n`;
    });
    return { success: true, message: msg, data: result.rows };
  } catch (error: any) {
    return { success: false, message: `❌ Erro: ${error.message}` };
  }
}

// Ativar/Desativar alarme
export async function toggleAlertRule(ruleId: number, enable: boolean): Promise<ActionResult> {
  try {
    const result = await pool.query('UPDATE alert_rules SET is_active = $1 WHERE id = $2 RETURNING *', [enable, ruleId]);
    if (result.rows.length === 0) return { success: false, message: `❌ Alarme ${ruleId} não encontrado` };
    return { success: true, message: `✅ Alarme ${enable ? 'ativado' : 'desativado'}!` };
  } catch (error: any) {
    return { success: false, message: `❌ Erro: ${error.message}` };
  }
}

// Deletar alarme
export async function deleteAlertRule(ruleId: number): Promise<ActionResult> {
  try {
    const result = await pool.query('DELETE FROM alert_rules WHERE id = $1 RETURNING *', [ruleId]);
    if (result.rows.length === 0) return { success: false, message: `❌ Alarme ${ruleId} não encontrado` };
    return { success: true, message: `✅ Alarme ID ${ruleId} deletado com sucesso!` };
  } catch (error: any) {
    return { success: false, message: `❌ Erro: ${error.message}` };
  }
}

// Atualizar configuração do dispositivo E enviar via MQTT
export async function updateDeviceConfig(params: {
  deviceId: number;
  efficiency?: number;
  calorificValue?: number;
  readingInterval?: number;
}): Promise<ActionResult> {
  try {
    const { deviceId, efficiency, calorificValue, readingInterval } = params;
    
    console.log('🔧 updateDeviceConfig chamado com:', { deviceId, efficiency, calorificValue, readingInterval });
    
    const updates: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (efficiency !== undefined) { 
      updates.push(`efficiency = $${idx++}`); 
      values.push(efficiency);
      console.log(`✅ Adicionando eficiência: ${efficiency}`);
    }
    if (calorificValue !== undefined) { 
      updates.push(`calorific_value = $${idx++}`); 
      values.push(calorificValue);
      console.log(`✅ Adicionando valor calorífico: ${calorificValue}`);
    }
    if (readingInterval !== undefined) { 
      updates.push(`reading_interval_sec = $${idx++}`); 
      values.push(readingInterval);
      console.log(`✅ Adicionando intervalo: ${readingInterval}`);
    }

    if (updates.length === 0) {
      console.log('❌ Nenhum parâmetro de configuração foi extraído');
      return { success: false, message: '❌ Nenhuma configuração fornecida. Ex: "mude eficiência para 0,85"' };
    }

    values.push(deviceId);
    const query = `UPDATE device_configs SET ${updates.join(', ')}, updated_at = NOW() WHERE device_id = $${idx} RETURNING *`;
    
    console.log('🔧 Query SQL:', query);
    console.log('🔧 Valores:', values);
    
    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      console.log(`❌ Dispositivo ${deviceId} não encontrado`);
      return { success: false, message: `❌ Dispositivo ${deviceId} não encontrado` };
    }
    
    console.log('✅ Configuração salva no banco:', result.rows[0]);
    
    // Buscar UUID do dispositivo para publicar via MQTT
    const deviceQuery = await pool.query('SELECT device_uuid FROM devices WHERE id = $1', [deviceId]);
    if (deviceQuery.rows.length > 0) {
      const deviceUuid = deviceQuery.rows[0].device_uuid;
      const configTopic = `comgas/prototype/${deviceUuid}/config`;
      
      // Preparar payload de configuração
      const configPayload: any = {};
      if (efficiency !== undefined) configPayload.efficiency = efficiency;
      if (calorificValue !== undefined) configPayload.calorific_value = calorificValue;
      if (readingInterval !== undefined) configPayload.reading_interval_sec = readingInterval;
      
      console.log('📡 Publicando via MQTT:', { topic: configTopic, payload: configPayload });
      
      // Publicar via MQTT
      const client = getMqttClient();
      client.publish(configTopic, JSON.stringify(configPayload), (err) => {
        if (err) {
          console.error('❌ Erro ao publicar configuração via MQTT:', err);
        } else {
          console.log(`✅ Configuração enviada via MQTT para dispositivo ${deviceUuid}`);
        }
      });
    }
    
    // Mensagem de sucesso detalhada
    let successMsg = '✅ Configuração atualizada e enviada ao dispositivo!\n\n';
    if (efficiency !== undefined) successMsg += `📊 Eficiência: ${efficiency} (${(efficiency * 100).toFixed(0)}%)\n`;
    if (calorificValue !== undefined) successMsg += `🔥 Valor Calorífico: ${calorificValue} kWh/m³\n`;
    if (readingInterval !== undefined) successMsg += `⏱️ Intervalo: ${readingInterval}s\n`;
    
    return { success: true, message: successMsg, data: result.rows[0] };
  } catch (error: any) {
    console.error('❌ Erro em updateDeviceConfig:', error);
    return { success: false, message: `❌ Erro: ${error.message}` };
  }
}
