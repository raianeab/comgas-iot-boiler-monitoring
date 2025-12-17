/**
 * Monitor de Alarmes
 * 
 * Serviço em background que verifica periodicamente se regras de alarme
 * foram violadas. Roda em intervalo configurável (padrão: 30 segundos)
 * e envia notificações por email quando alarmes são disparados.
 * 
 * Este serviço complementa a avaliação em tempo real feita pelo
 * alertEvaluationService, fornecendo verificação periódica adicional
 * para garantir que nenhum alarme seja perdido.
 */

import pool from '../config/supabaseClient';
import { sendAlarmEmail, AlarmData } from './emailService';

/**
 * Verifica todos os alarmes ativos e dispara notificações se necessário
 * 
 * Processo:
 * 1. Busca todas as regras ativas
 * 2. Para cada regra, busca última leitura do dispositivo
 * 3. Avalia se condição foi violada
 * 4. Cria alerta e envia email se for primeira vez
 * 5. Atualiza estado do alarme para evitar spam de emails
 * 
 * @note Este processo é executado periodicamente pelo startAlarmMonitoring
 */
export async function checkAlarms() {
  try {
    console.log('🔍 Verificando alarmes...');

    // Buscar todos os alarmes ativos
    const alarmsResult = await pool.query(`
      SELECT ar.*, d.name as device_name, d.device_uuid
      FROM alert_rules ar
      JOIN devices d ON ar.device_id = d.id
      WHERE ar.is_active = true
    `);

    console.log(`📋 ${alarmsResult.rows.length} alarme(s) ativo(s)`);

    for (const alarm of alarmsResult.rows) {
      // Buscar última leitura do dispositivo
      const readingResult = await pool.query(`
        SELECT * FROM sensor_readings
        WHERE device_id = $1
        ORDER BY time DESC
        LIMIT 1
      `, [alarm.device_id]);

      if (readingResult.rows.length === 0) {
        console.log(`⚠️ Nenhuma leitura encontrada para dispositivo ${alarm.device_id}`);
        continue;
      }

      const reading = readingResult.rows[0];

      // Mapear nomes de métricas para colunas do banco
      const metricMap: { [key: string]: string } = {
        'temp_ida': 'temperature_ida',
        'temp_retorno': 'temperature_retorno',
        'flow_rate': 'flow_rate',
        'energy_daily': 'energy_daily',
        'delta_t': 'delta_t',
      };

      const columnName = metricMap[alarm.metric] || alarm.metric;
      const currentValue = reading[columnName];

      if (currentValue === null || currentValue === undefined) {
        console.log(`⚠️ Métrica ${alarm.metric} (coluna: ${columnName}) não encontrada na leitura`);
        console.log(`📋 Colunas disponíveis:`, Object.keys(reading));
        continue;
      }

      // Verificar se alarme deve disparar
      let shouldTrigger = false;
      let reason = '';

      if (alarm.condition === 'greater_than' && currentValue > alarm.threshold_value) {
        shouldTrigger = true;
        reason = `${currentValue} > ${alarm.threshold_value}`;
      } else if (alarm.condition === 'less_than' && currentValue < alarm.threshold_value) {
        shouldTrigger = true;
        reason = `${currentValue} < ${alarm.threshold_value}`;
      } else if (alarm.condition === 'outside_range') {
        if (currentValue < alarm.threshold_min || currentValue > alarm.threshold_max) {
          shouldTrigger = true;
          reason = `${currentValue} fora de [${alarm.threshold_min}, ${alarm.threshold_max}]`;
        }
      }

      if (shouldTrigger) {
        console.log(`🚨 Alarme "${alarm.name}" disparado! ${reason}`);

        // Verificar se já existe um estado ativo para este alarme
        const alertStateResult = await pool.query(`
          SELECT * FROM alert_state
          WHERE device_id = $1 AND rule_id = $2 AND is_active = true
        `, [alarm.device_id, alarm.id]);

        // ✅ ENVIAR EMAIL IMEDIATAMENTE (sem esperar)
        const isFirstTrigger = alertStateResult.rows.length === 0;

        // Log especial para alarmes críticos
        if (alarm.severity === 'critical') {
          console.log('\n' + '🚨'.repeat(40));
          console.log('🚨 ALARME CRÍTICO DETECTADO - ENVIANDO EMAIL IMEDIATAMENTE 🚨');
          console.log('🚨'.repeat(40) + '\n');
        }

        console.log(`\n✅ ALARME ${alarm.severity.toUpperCase()} DISPARADO`);
        console.log(`📧 Disparando envio de email (${isFirstTrigger ? '1º' : 'novo'} disparo)...\n`);

        // Usar email do .env (TEST_EMAIL)
        const testEmail = process.env.TEST_EMAIL;

        if (!testEmail) {
          console.log('\n' + '⚠️'.repeat(40));
          console.log('⚠️ TEST_EMAIL NÃO CONFIGURADO NO .ENV!');
          console.log('⚠️'.repeat(40));
          console.log('⚠️ Adicione no arquivo .env:');
          console.log('   TEST_EMAIL=seu-email@gmail.com');
          console.log('⚠️'.repeat(40) + '\n');
          continue;
        }

        console.log(`📧 Email de destino: ${testEmail}`);

        // Preparar dados do alarme
        const alarmData: AlarmData = {
          id: alarm.id,
          name: alarm.name,
          metric: alarm.metric,
          condition: alarm.condition,
          threshold: alarm.threshold_value,
          thresholdMin: alarm.threshold_min,
          thresholdMax: alarm.threshold_max,
          currentValue,
          severity: alarm.severity as 'critical' | 'high' | 'medium' | 'low',
          deviceName: alarm.device_name,
          timestamp: new Date(),
        };

        // 🚀 ENVIAR EMAIL DE FORMA ASSÍNCRONA (não bloqueia)
        sendAlarmEmail(testEmail, alarmData).then(success => {
          if (success) {
            console.log('\n' + '='.repeat(80));
            console.log('📧 EMAIL ENVIADO COM SUCESSO!');
            console.log('='.repeat(80));
            console.log(`📊 Alarme: ${alarm.name}`);
            console.log(`🔴 Severidade: ${alarm.severity.toUpperCase()}`);
            console.log(`📈 Valor: ${currentValue} (Limite: ${alarm.threshold_value || `${alarm.threshold_min}-${alarm.threshold_max}`})`);
            console.log(`👥 Destinatário: ${testEmail}`);
            console.log(`🕐 Horário: ${new Date().toLocaleString('pt-BR')}`);
            console.log('='.repeat(80) + '\n');
          } else {
            console.log('\n' + '='.repeat(80));
            console.log('❌ FALHA AO ENVIAR EMAIL');
            console.log('='.repeat(80));
            console.log('⚠️ Verifique a configuração SMTP no arquivo .env');
            console.log('⚠️ Email destino: ' + testEmail);
            console.log('='.repeat(80) + '\n');
          }
        }).catch(error => {
          console.error('❌ Erro ao enviar email:', error);
        });

        // Atualizar estado no banco (depois de disparar o email)
        if (isFirstTrigger) {
          await pool.query(`
            INSERT INTO alert_state (device_id, rule_id, metric, is_active, first_triggered_at, last_alerted_at, alert_count, last_value)
            VALUES ($1, $2, $3, true, NOW(), NOW(), 1, $4)
          `, [alarm.device_id, alarm.id, alarm.metric, currentValue]);
        } else {
          await pool.query(`
            UPDATE alert_state 
            SET last_alerted_at = NOW(), 
                alert_count = alert_count + 1,
                last_value = $1
            WHERE device_id = $2 AND rule_id = $3
          `, [currentValue, alarm.device_id, alarm.id]);
        }
      } else {
        // Condição não está mais ativa - verificar se precisa resolver
        const alertStateResult = await pool.query(`
          SELECT * FROM alert_state
          WHERE device_id = $1 AND rule_id = $2 AND is_active = true
        `, [alarm.device_id, alarm.id]);

        if (alertStateResult.rows.length > 0) {
          // Resolver o alarme
          await pool.query(`
            UPDATE alert_state 
            SET is_active = false, 
                resolved_at = NOW()
            WHERE device_id = $1 AND rule_id = $2
          `, [alarm.device_id, alarm.id]);

          console.log(`✅ Alarme "${alarm.name}" resolvido (valor: ${currentValue})`);
        }
      }
    }
  } catch (error) {
    console.error('❌ Erro ao verificar alarmes:', error);
  }
}

/**
 * Inicia o monitoramento periódico de alarmes
 * 
 * Executa verificação imediatamente e depois em intervalos regulares.
 * O intervalo padrão de 30 segundos balanceia responsividade e carga no servidor.
 * 
 * @param intervalSeconds - Intervalo entre verificações em segundos (padrão: 30)
 */
export function startAlarmMonitoring(intervalSeconds: number = 30) {
  console.log(`🔍 Iniciando monitoramento de alarmes (intervalo: ${intervalSeconds}s)...`);

  // Executar verificação imediatamente (não esperar primeiro intervalo)
  checkAlarms();

  // Configurar intervalo para verificações periódicas
  const intervalMs = intervalSeconds * 1000;
  setInterval(checkAlarms, intervalMs);
}

/**
 * Para o monitoramento de alarmes
 * 
 * Útil para testes ou quando o servidor está sendo desligado.
 * Limpa o intervalo para evitar vazamentos de memória.
 */
let monitoringInterval: NodeJS.Timeout | null = null;

export function stopAlarmMonitoring() {
  if (monitoringInterval) {
    clearInterval(monitoringInterval);
    monitoringInterval = null;
    console.log('⏹️ Monitoramento de alarmes parado');
  }
}
