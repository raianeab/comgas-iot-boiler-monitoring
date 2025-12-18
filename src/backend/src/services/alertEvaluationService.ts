/**
 * Serviço de Avaliação de Regras de Alarme
 * 
 * Avalia se dados de telemetria violam regras de alarme configuradas
 * e cria alertas quando necessário. Este serviço é chamado automaticamente
 * sempre que novos dados de telemetria são recebidos via MQTT.
 * 
 * Fluxo:
 * 1. Busca regras ativas do dispositivo
 * 2. Extrai valores das métricas dos dados recebidos
 * 3. Avalia cada regra contra os valores
 * 4. Cria alerta se regra for violada
 * 5. Envia email se configurado
 */

import pool from '../config/supabaseClient';
import { sendAlarmEmail, AlarmData } from './emailService';

interface AlertRule {
  id: number;
  device_id: number;
  name: string;
  metric: string;
  condition: string;
  threshold_value?: number;
  threshold_min?: number;
  threshold_max?: number;
  severity: string;
  notification_email?: string;
}

interface TelemetryData {
  temperature_ida?: number;
  temperature_retorno?: number;
  flow_rate_lpm?: number;
  calculated_kwh?: number;
  gas_m3?: number;
}

/**
 * Busca todas as regras ativas para um dispositivo
 * 
 * Retorna apenas regras com is_active = true, permitindo que
 * regras sejam temporariamente desativadas sem serem deletadas.
 */
export async function getActiveRules(deviceId: number): Promise<AlertRule[]> {
  try {
    const result = await pool.query(
      'SELECT * FROM alert_rules WHERE device_id = $1 AND is_active = true',
      [deviceId]
    );
    return result.rows;
  } catch (error) {
    console.error('Erro ao buscar regras ativas:', error);
    return [];
  }
}

/**
 * Extrai o valor de uma métrica específica dos dados de telemetria
 * 
 * Suporta métricas diretas (temp_ida, temp_retorno, flow_rate) e
 * métricas calculadas (delta_t = diferença de temperatura).
 * 
 * @param data - Dados de telemetria recebidos
 * @param metric - Nome da métrica a extrair
 * @returns Valor da métrica ou null se não disponível
 */
function extractMetricValue(data: TelemetryData, metric: string): number | null {
  switch (metric) {
    case 'temp_ida':
      return data.temperature_ida || null;
    case 'temp_retorno':
      return data.temperature_retorno || null;
    case 'flow_rate':
      return data.flow_rate_lpm || null;
    case 'delta_t':
      if (data.temperature_ida && data.temperature_retorno) {
        return data.temperature_ida - data.temperature_retorno;
      }
      return null;
    default:
      return null;
  }
}

/**
 * Avalia se uma condição de regra foi violada
 * 
 * Suporta três tipos de condições:
 * - greater_than: Valor acima do threshold
 * - less_than: Valor abaixo do threshold
 * - outside_range: Valor fora do intervalo [min, max]
 * 
 * @param value - Valor atual da métrica
 * @param rule - Regra a ser avaliada
 * @returns true se a condição foi violada (alarme deve disparar)
 */
function evaluateCondition(value: number | null, rule: AlertRule): boolean {
  if (value === null) return false;

  switch (rule.condition) {
    case 'greater_than':
      return rule.threshold_value !== undefined && value > rule.threshold_value;
    
    case 'less_than':
      return rule.threshold_value !== undefined && value < rule.threshold_value;
    
    case 'outside_range':
      return (
        rule.threshold_min !== undefined &&
        rule.threshold_max !== undefined &&
        (value < rule.threshold_min || value > rule.threshold_max)
      );
    
    case 'inside_range':
      return (
        rule.threshold_min !== undefined &&
        rule.threshold_max !== undefined &&
        value >= rule.threshold_min &&
        value <= rule.threshold_max
      );
    
    default:
      return false;
  }
}

/**
 * Cria um alerta no banco de dados e envia email (com controle de 10 minutos)
 */
async function createAlert(rule: AlertRule, value: number, deviceName?: string, shouldSendEmail: boolean = false): Promise<void> {
  try {
    const message = formatAlertMessage(rule, value);
    
    await pool.query(
      `INSERT INTO alerts (device_id, type, severity, message, value, threshold, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [
        rule.device_id,
        rule.metric,
        rule.severity,
        message,
        value,
        rule.threshold_value || rule.threshold_min || rule.threshold_max
      ]
    );

    console.log(`🚨 Alerta criado: [${rule.severity.toUpperCase()}] ${rule.name} - ${message}`);

    // 📧 ENVIAR EMAIL APENAS SE PERMITIDO (controle de 10 minutos)
    if (shouldSendEmail) {
      // Usar email específico da regra ou email padrão do sistema
      const emailToSend = rule.notification_email || process.env.TEST_EMAIL;
      
      if (emailToSend) {
        const alarmData: AlarmData = {
          id: rule.id,
          name: rule.name,
          metric: rule.metric,
          condition: rule.condition,
          threshold: rule.threshold_value,
          thresholdMin: rule.threshold_min,
          thresholdMax: rule.threshold_max,
          currentValue: value,
          severity: rule.severity as 'critical' | 'high' | 'medium' | 'low',
          deviceName: deviceName || `Dispositivo ${rule.device_id}`,
          timestamp: new Date(),
        };

        // Enviar email de forma assíncrona (não bloqueia)
        sendAlarmEmail(emailToSend, alarmData).then(success => {
          if (success) {
            console.log(`📧 ✅ Email enviado para ${emailToSend}`);
          } else {
            console.log(`📧 ❌ Falha ao enviar email para ${emailToSend}`);
          }
        }).catch(error => {
          console.error('❌ Erro ao enviar email:', error);
        });
      } else {
        console.log('⚠️ Nenhum email configurado (nem na regra nem TEST_EMAIL) - Email não enviado');
      }
    } else {
      console.log('⏳ Email não enviado (aguardando intervalo de 10 minutos)');
    }
  } catch (error) {
    console.error('Erro ao criar alerta:', error);
  }
}

/**
 * Formata a mensagem do alerta
 */
function formatAlertMessage(rule: AlertRule, value: number): string {
  const metricLabels: { [key: string]: string } = {
    'temp_ida': 'Temperatura de Ida',
    'temp_retorno': 'Temperatura de Retorno',
    'delta_t': 'Delta T',
    'flow_rate': 'Vazão',
    'energy_daily': 'Energia Diária',
    'gas_daily': 'Gás Diário',
    'cost_daily': 'Custo Diário'
  };

  const metricUnits: { [key: string]: string } = {
    'temp_ida': '°C',
    'temp_retorno': '°C',
    'delta_t': '°C',
    'flow_rate': 'L/min',
    'energy_daily': 'kWh',
    'gas_daily': 'm³',
    'cost_daily': 'R$'
  };

  const metricLabel = metricLabels[rule.metric] || rule.metric;
  const unit = metricUnits[rule.metric] || '';

  let message = `${rule.name}: ${metricLabel} = ${value.toFixed(2)} ${unit}`;

  switch (rule.condition) {
    case 'greater_than':
      message += ` (limite: > ${rule.threshold_value} ${unit})`;
      break;
    case 'less_than':
      message += ` (limite: < ${rule.threshold_value} ${unit})`;
      break;
    case 'outside_range':
      message += ` (fora do intervalo: [${rule.threshold_min}, ${rule.threshold_max}] ${unit})`;
      break;
    case 'inside_range':
      message += ` (dentro do intervalo: [${rule.threshold_min}, ${rule.threshold_max}] ${unit})`;
      break;
  }

  return message;
}

/**
 * Verifica o estado do alarme para uma regra específica
 * Retorna informações sobre se o alarme está ativo e quando foi o último alerta
 */
async function getAlertState(deviceId: number, ruleId: number): Promise<{
  isActive: boolean;
  lastAlertedAt: Date | null;
  alertCount: number;
}> {
  try {
    const result = await pool.query(
      `SELECT is_active, last_alerted_at, alert_count
       FROM alert_state
       WHERE device_id = $1 AND rule_id = $2`,
      [deviceId, ruleId]
    );

    if (result.rows.length === 0) {
      return { isActive: false, lastAlertedAt: null, alertCount: 0 };
    }

    return {
      isActive: result.rows[0].is_active,
      lastAlertedAt: result.rows[0].last_alerted_at,
      alertCount: parseInt(result.rows[0].alert_count),
    };
  } catch (error) {
    console.error('Erro ao verificar estado do alarme:', error);
    return { isActive: false, lastAlertedAt: null, alertCount: 0 };
  }
}

/**
 * Ativa um alarme (primeira vez ou reativação)
 */
async function activateAlert(deviceId: number, rule: AlertRule, value: number): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO alert_state (device_id, rule_id, metric, first_triggered_at, last_alerted_at, last_value)
       VALUES ($1, $2, $3, NOW(), NOW(), $4)
       ON CONFLICT (device_id, rule_id)
       DO UPDATE SET
         is_active = TRUE,
         last_alerted_at = NOW(),
         alert_count = alert_state.alert_count + 1,
         last_value = $4,
         resolved_at = NULL`,
      [deviceId, rule.id, rule.metric, value]
    );
  } catch (error) {
    console.error('Erro ao ativar alarme:', error);
  }
}

/**
 * Resolve um alarme (condição normalizada)
 */
async function resolveAlert(deviceId: number, ruleId: number): Promise<void> {
  try {
    const result = await pool.query(
      `UPDATE alert_state
       SET is_active = FALSE, resolved_at = NOW()
       WHERE device_id = $1 AND rule_id = $2 AND is_active = TRUE
       RETURNING *`,
      [deviceId, ruleId]
    );

    if (result.rows.length > 0) {
      console.log(`✅ Alarme resolvido: Regra ${ruleId} - Dispositivo ${deviceId}`);
    }
  } catch (error) {
    console.error('Erro ao resolver alarme:', error);
  }
}

/**
 * Verifica se deve reenviar o alerta (após intervalo configurado)
 * Intervalo padrão: 10 minutos
 */
function shouldResendAlert(lastAlertedAt: Date | null, intervalMinutes: number = 10): boolean {
  if (!lastAlertedAt) return true;
  
  const now = new Date();
  const diffMs = now.getTime() - new Date(lastAlertedAt).getTime();
  const diffMinutes = diffMs / (1000 * 60);
  
  return diffMinutes >= intervalMinutes;
}

/**
 * Avalia todas as regras ativas para um dispositivo
 * Implementa lógica de estado para evitar duplicatas e permitir reenvio periódico
 */
export async function evaluateAlertRules(deviceId: number, data: TelemetryData): Promise<void> {
  try {
    // Buscar regras ativas
    const rules = await getActiveRules(deviceId);

    if (rules.length === 0) {
      return; // Sem regras para avaliar
    }

    // Avaliar cada regra
    for (const rule of rules) {
      // Extrair valor da métrica
      const value = extractMetricValue(data, rule.metric);

      if (value === null) {
        continue; // Métrica não disponível nos dados
      }

      // Avaliar condição
      const triggered = evaluateCondition(value, rule);

      // Buscar estado atual do alarme
      const alertState = await getAlertState(deviceId, rule.id);

      if (triggered) {
        // ✅ CONDIÇÃO CRÍTICA DETECTADA
        
        // Buscar nome do dispositivo
        const deviceResult = await pool.query('SELECT name FROM devices WHERE id = $1', [deviceId]);
        const deviceName = deviceResult.rows[0]?.name || `Dispositivo ${deviceId}`;
        
        if (!alertState.isActive) {
          // 🆕 PRIMEIRO ALERTA - Condição detectada pela primeira vez
          console.log(`🚨 [NOVO] Alarme detectado: ${rule.name}`);
          await activateAlert(deviceId, rule, value);
          await createAlert(rule, value, deviceName, true); // ✅ Envia email
        } else {
          // 🔄 ALERTA JÁ ATIVO - Verificar se passou 10 minutos
          if (shouldResendAlert(alertState.lastAlertedAt, 10)) {
            console.log(`🔄 [REENVIO] Alarme persiste: ${rule.name} (${alertState.alertCount + 1}x)`);
            await activateAlert(deviceId, rule, value);
            await createAlert(rule, value, deviceName, true); // ✅ Envia email (passou 10 min)
          } else {
            // ⏳ Aguardando intervalo de 10 minutos
            const minutesSince = Math.floor((Date.now() - new Date(alertState.lastAlertedAt!).getTime()) / (60 * 1000));
            console.log(`⏳ [ATIVO] Alarme ativo: ${rule.name} (${minutesSince}/10 minutos)`);
          }
        }
      } else {
        // ✅ CONDIÇÃO NORMALIZADA
        
        if (alertState.isActive) {
          // 🎉 ALARME RESOLVIDO - Condição voltou ao normal
          console.log(`✅ [RESOLVIDO] Alarme normalizado: ${rule.name}`);
          await resolveAlert(deviceId, rule.id);
        }
        // Condição normal e alarme já estava inativo - nada a fazer
      }
    }
  } catch (error) {
    console.error('Erro ao avaliar regras de alarme:', error);
  }
}

/**
 * Avalia regras diárias (energia, gás, custo)
 * Deve ser chamado periodicamente (ex: a cada hora ou no fim do dia)
 */
export async function evaluateDailyRules(deviceId: number): Promise<void> {
  try {
    const rules = await getActiveRules(deviceId);
    const dailyRules = rules.filter(r => 
      r.metric === 'energy_daily' || 
      r.metric === 'gas_daily' || 
      r.metric === 'cost_daily'
    );

    if (dailyRules.length === 0) {
      return;
    }

    // Buscar estatísticas do dia
    const today = new Date().toISOString().split('T')[0];
    const result = await pool.query(
      `SELECT 
        SUM(calculated_kwh) as energy_daily,
        SUM(gas_m3) as gas_daily
      FROM sensor_readings
      WHERE device_id = $1 
        AND time >= $2::date 
        AND time < ($2::date + INTERVAL '1 day')`,
      [deviceId, today]
    );

    const stats = result.rows[0];
    const energyDaily = parseFloat(stats.energy_daily) || 0;
    const gasDaily = parseFloat(stats.gas_daily) || 0;
    const costDaily = gasDaily * 3.5; // Custo estimado (R$ 3,50/m³)

    const dailyData: { [key: string]: number } = {
      'energy_daily': energyDaily,
      'gas_daily': gasDaily,
      'cost_daily': costDaily
    };

    // Avaliar cada regra diária
    for (const rule of dailyRules) {
      const value = dailyData[rule.metric];
      const triggered = evaluateCondition(value, rule);

      // Buscar estado atual do alarme
      const alertState = await getAlertState(deviceId, rule.id);

      if (triggered) {
        // Buscar nome do dispositivo
        const deviceResult = await pool.query('SELECT name FROM devices WHERE id = $1', [deviceId]);
        const deviceName = deviceResult.rows[0]?.name || `Dispositivo ${deviceId}`;
        
        if (!alertState.isActive) {
          // Primeiro alerta
          console.log(`🚨 [NOVO] Alarme diário detectado: ${rule.name}`);
          await activateAlert(deviceId, rule, value);
          await createAlert(rule, value, deviceName, true); // ✅ Envia email
        } else if (shouldResendAlert(alertState.lastAlertedAt, 60)) {
          // Reenviar após 1 hora para regras diárias
          console.log(`🔄 [REENVIO] Alarme diário persiste: ${rule.name}`);
          await activateAlert(deviceId, rule, value);
          await createAlert(rule, value, deviceName, true); // ✅ Envia email
        }
      } else {
        if (alertState.isActive) {
          // Alarme resolvido
          console.log(`✅ [RESOLVIDO] Alarme diário normalizado: ${rule.name}`);
          await resolveAlert(deviceId, rule.id);
        }
      }
    }
  } catch (error) {
    console.error('Erro ao avaliar regras diárias:', error);
  }
}
