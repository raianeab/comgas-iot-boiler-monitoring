import { GoogleGenerativeAI } from '@google/generative-ai';
import { createAlertRule, listAlertRules, toggleAlertRule, deleteAlertRule, updateDeviceConfig, ActionResult } from './chatbotActions';
import pool from '../config/supabaseClient';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

// Padrões de detecção de intenções - CENTENAS DE VARIAÇÕES
const INTENT_PATTERNS = {
  createAlarm: [
    // Criar/Adicionar
    /cri(e|ar|a)\s+(um\s+)?(alarme|alerta)/i,
    /adicion(e|ar|a)\s+(um\s+)?(alarme|alerta)/i,
    /nov(o|a)\s+(alarme|alerta)/i,
    /configur(e|ar|a)\s+(um\s+)?(alarme|alerta)/i,
    /defin(a|ir|e)\s+(um\s+)?(alarme|alerta)/i,
    /cadastr(e|ar|a)\s+(um\s+)?(alarme|alerta)/i,
    /registr(e|ar|a)\s+(um\s+)?(alarme|alerta)/i,
    /insir(a|ir)\s+(um\s+)?(alarme|alerta)/i,
    // Avisar/Notificar
    /me\s+avis(e|ar|a)\s+(quando|se)/i,
    /notifiqu(e|ar|a)\s+quando/i,
    /alert(e|ar|a)\s+quando/i,
    /quero\s+(ser\s+)?(avisado|notificado|alertado)/i,
    /preciso\s+(ser\s+)?(avisado|notificado)/i,
    // Monitorar
    /monitor(e|ar|a)/i,
    /acompanhe/i,
    /fique\s+de\s+olho/i,
    /observ(e|ar|a)/i,
  ],
  
  listAlarms: [
    /list(e|ar|a)\s+(os\s+|todos\s+os\s+)?(alarmes|alertas)/i,
    /mostr(e|ar|a)\s+(os\s+)?(alarmes|alertas)/i,
    /v(er|eja)\s+(os\s+)?(alarmes|alertas)/i,
    /quais\s+(são\s+)?os\s+(alarmes|alertas)/i,
    /exib(a|ir|e)\s+(os\s+)?(alarmes|alertas)/i,
    /consult(e|ar|a)\s+(os\s+)?(alarmes|alertas)/i,
    /visualiz(e|ar|a)\s+(os\s+)?(alarmes|alertas)/i,
  ],
  
  toggleAlarm: [
    /desativ(e|ar|a)\s+(o\s+)?(único|unico|alarme)/i,
    /ativ(e|ar|a)\s+(o\s+)?(único|unico|alarme)/i,
    /deslig(ue|e|ar|a)\s+(o\s+)?(único|unico|alarme)/i,
    /lig(ue|e|ar|a)\s+(o\s+)?(único|unico|alarme)/i,
    /paus(e|ar|a)\s+(o\s+)?(único|unico|alarme)/i,
    /retom(e|ar|a)\s+(o\s+)?(único|unico|alarme)/i,
  ],
  
  deleteAlarm: [
    /delet(e|ar|a)\s+(o\s+)?(único|unico|alarme)/i,
    /exclu(a|ir|i)\s+(o\s+)?(único|unico|alarme)/i,
    /remov(a|er|e)\s+(o\s+)?(único|unico|alarme)/i,
    /apag(a|ar|ue)\s+(o\s+)?(único|unico|alarme)/i,
    /tir(e|ar|a)\s+(o\s+)?(único|unico|alarme)/i,
    /elimine?\s+(o\s+)?(único|unico|alarme)/i,
  ],
  
  updateConfig: [
    // Eficiência - MUITAS VARIAÇÕES
    /mud(e|ar|a)\s+(a\s+)?efici[eê]ncia/i,
    /alter(e|ar|a)\s+(a\s+)?efici[eê]ncia/i,
    /configur(e|ar|a)\s+(a\s+)?efici[eê]ncia/i,
    /defin(a|ir|e)\s+(a\s+)?efici[eê]ncia/i,
    /ajust(e|ar|a)\s+(a\s+)?efici[eê]ncia/i,
    /coloc(a|ar|ue)\s+(a\s+)?efici[eê]ncia/i,
    /efici[eê]ncia\s+(para|em|de)/i,
    /seta?\s+(a\s+)?efici[eê]ncia/i,
    /atualiz(e|ar|a)\s+(a\s+)?efici[eê]ncia/i,
    /troc(a|ar|ue)\s+(a\s+)?efici[eê]ncia/i,
    /modifique?\s+(a\s+)?efici[eê]ncia/i,
    // Padrões diretos com números
    /efici[eê]ncia\s*\d+/i,
    /\d+\s*efici[eê]ncia/i,
    /para\s+\d+[,.]?\d*\s*%?/i,
    // Intervalo
    /mud(e|ar|a)\s+(o\s+)?intervalo/i,
    /alter(e|ar|a)\s+(o\s+)?intervalo/i,
    /configur(e|ar|a)\s+(o\s+)?intervalo/i,
    /defin(a|ir|e)\s+(o\s+)?intervalo/i,
    /ajust(e|ar|a)\s+(o\s+)?intervalo/i,
    /intervalo\s+(para|de|em)/i,
    /cada\s+\d+\s*segundo/i,
    // Valor calorífico
    /mud(e|ar|a)\s+(o\s+)?valor\s+calor[ií]fico/i,
    /alter(e|ar|a)\s+(o\s+)?valor\s+calor[ií]fico/i,
    /configur(e|ar|a)\s+(o\s+)?valor\s+calor[ií]fico/i,
  ],
};

// Detectar se é uma ação com padrões robustos
export function detectIntent(message: string): { isAction: boolean; action?: string } {
  const msg = message.toLowerCase();
  console.log('🔍 Detectando intenção:', msg);
  
  // Testar cada categoria de intenção
  for (const [action, patterns] of Object.entries(INTENT_PATTERNS)) {
    for (const pattern of patterns) {
      if (pattern.test(msg)) {
        console.log(`✅ Detectado: ${action} (padrão: ${pattern})`);
        return { isAction: true, action };
      }
    }
  }
  
  console.log('❌ Nenhuma ação detectada');
  return { isAction: false };
}

// Extrair parâmetros com análise ULTRA ROBUSTA
function extractParams(message: string, action: string): any {
  const msg = message.toLowerCase();
  
  if (action === 'createAlarm') {
    // 1. DETERMINAR MÉTRICA com mais variações
    let metric = 'temp_ida';
    let metricName = 'Temperatura de Ida';
    
    if (/retorno|volta|saída/i.test(msg)) {
      metric = 'temp_retorno';
      metricName = 'Temperatura de Retorno';
    } else if (/vaz[ãa]o|fluxo|litros/i.test(msg)) {
      metric = 'flow_rate';
      metricName = 'Vazão';
    } else if (/energia|kwh|consumo/i.test(msg)) {
      metric = 'energy_daily';
      metricName = 'Energia Diária';
    } else if (/delta|diferen[çc]a|varia[çc][ãa]o/i.test(msg)) {
      metric = 'delta_t';
      metricName = 'Delta T';
    } else if (/ida|entrada/i.test(msg)) {
      metric = 'temp_ida';
      metricName = 'Temperatura de Ida';
    }
    
    // 2. DETERMINAR CONDIÇÃO E THRESHOLD - ORDEM CRÍTICA!
    let condition = 'greater_than';
    let conditionName = 'acima de';
    let threshold = 80;
    let thresholdMin: number | undefined;
    let thresholdMax: number | undefined;
    
    // PRIORIDADE 1: INTERVALO (ENTRE X E Y) - MAIS VARIAÇÕES
    const betweenPatterns = [
      /entre\s+(\d+(?:[,.]\d+)?)\s+e\s+(\d+(?:[,.]\d+)?)/i,
      /de\s+(\d+(?:[,.]\d+)?)\s+a(?:té)?\s+(\d+(?:[,.]\d+)?)/i,
      /no\s+intervalo\s+(?:de\s+)?(\d+(?:[,.]\d+)?)\s+(?:a|e)\s+(\d+(?:[,.]\d+)?)/i,
      /faixa\s+(?:de\s+)?(\d+(?:[,.]\d+)?)\s+(?:a|e)\s+(\d+(?:[,.]\d+)?)/i,
    ];
    
    let betweenMatch: RegExpMatchArray | null = null;
    for (const pattern of betweenPatterns) {
      betweenMatch = msg.match(pattern);
      if (betweenMatch) break;
    }
    
    if (betweenMatch) {
      condition = 'outside_range';
      thresholdMin = parseFloat(betweenMatch[1].replace(',', '.'));
      thresholdMax = parseFloat(betweenMatch[2].replace(',', '.'));
      conditionName = `fora do intervalo ${thresholdMin}-${thresholdMax}`;
      console.log(`📊 Intervalo detectado: ${thresholdMin} a ${thresholdMax}`);
    }
    // PRIORIDADE 2: MENOR/ABAIXO (mais específico)
    else if (/menor|abaixo|inferior|cair|baixar|diminuir|reduzir/i.test(msg)) {
      condition = 'less_than';
      conditionName = 'abaixo de';
      
      const lessPatterns = [
        /menor\s+(?:de|que|do\s+que)\s+(\d+(?:[,.]\d+)?)/i,
        /abaixo\s+de\s+(\d+(?:[,.]\d+)?)/i,
        /inferior\s+a\s+(\d+(?:[,.]\d+)?)/i,
        /(?:cair|baixar|diminuir|reduzir)\s+(?:para\s+)?(?:menos\s+de\s+)?(\d+(?:[,.]\d+)?)/i,
        /ficar\s+menor\s+(?:de|que)\s+(\d+(?:[,.]\d+)?)/i,
        /menos\s+(?:de|que)\s+(\d+(?:[,.]\d+)?)/i,
      ];
      
      for (const pattern of lessPatterns) {
        const match = msg.match(pattern);
        if (match) {
          threshold = parseFloat(match[1].replace(',', '.'));
          console.log(`📉 Menor que detectado: ${threshold}`);
          break;
        }
      }
    }
    // PRIORIDADE 3: MAIOR/ACIMA
    else if (/maior|acima|superior|passar|ultrapassar|exceder|subir|aumentar/i.test(msg)) {
      condition = 'greater_than';
      conditionName = 'acima de';
      
      const greaterPatterns = [
        /maior\s+(?:de|que|do\s+que)\s+(\d+(?:[,.]\d+)?)/i,
        /acima\s+de\s+(\d+(?:[,.]\d+)?)/i,
        /superior\s+a\s+(\d+(?:[,.]\d+)?)/i,
        /(?:passar|ultrapassar|exceder)\s+(?:de|dos)?\s*(\d+(?:[,.]\d+)?)/i,
        /(?:subir|aumentar)\s+(?:para\s+)?(?:mais\s+de\s+)?(\d+(?:[,.]\d+)?)/i,
        /mais\s+(?:de|que)\s+(\d+(?:[,.]\d+)?)/i,
      ];
      
      for (const pattern of greaterPatterns) {
        const match = msg.match(pattern);
        if (match) {
          threshold = parseFloat(match[1].replace(',', '.'));
          console.log(`📈 Maior que detectado: ${threshold}`);
          break;
        }
      }
    }
    // PRIORIDADE 4: Padrão genérico - pegar qualquer número
    else {
      const genericMatch = msg.match(/(\d+(?:[,.]\d+)?)\s*(?:graus|°c|celsius|%)?/i);
      if (genericMatch) {
        threshold = parseFloat(genericMatch[1].replace(',', '.'));
        console.log(`🔢 Número genérico detectado: ${threshold}`);
      }
    }
    
    // 3. SEVERIDADE com mais variações
    let severity = 'medium';
    let severityName = 'Média';
    
    if (/cr[íi]tic[oa]|urgente|emergência|emergencia|grave|sério|serio/i.test(msg)) {
      severity = 'critical';
      severityName = 'Crítica';
    } else if (/alt[oa]|importante|priorit[áa]ri[oa]|relevante/i.test(msg)) {
      severity = 'high';
      severityName = 'Alta';
    } else if (/baix[oa]|leve|simples|informativo/i.test(msg)) {
      severity = 'low';
      severityName = 'Baixa';
    }
    
    // 4. NOME EM PORTUGUÊS
    const unit = metric.includes('temp') ? '°C' : metric === 'flow_rate' ? ' L/min' : metric === 'energy_daily' ? ' kWh' : '';
    let name: string;
    
    if (thresholdMin !== undefined && thresholdMax !== undefined) {
      name = `${metricName} fora do intervalo ${thresholdMin}-${thresholdMax}${unit}`;
    } else {
      name = `${metricName} ${conditionName} ${threshold}${unit}`;
    }
    
    console.log(`📋 Alarme: "${name}" | Severidade: ${severityName}`);
    
    // 5. EXTRAIR EMAIL (se fornecido)
    let notificationEmail: string | undefined;
    const emailPatterns = [
      /(?:para|no|em|pro)\s+(?:o\s+)?(?:email|e-mail|e mail)\s*:?\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i,
      /(?:envie|mande|notifique|avise)\s+(?:para|no|em|pro)\s+([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i,
      /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i, // Email sozinho
    ];
    
    for (const pattern of emailPatterns) {
      const emailMatch = message.match(pattern); // Usar message original (não lowercase)
      if (emailMatch) {
        notificationEmail = emailMatch[1];
        console.log(`📧 Email detectado: ${notificationEmail}`);
        break;
      }
    }
    
    const params: any = {
      deviceId: 'auto',
      name,
      metric,
      condition,
      severity
    };
    
    if (thresholdMin !== undefined && thresholdMax !== undefined) {
      params.thresholdMin = thresholdMin;
      params.thresholdMax = thresholdMax;
    } else {
      params.threshold = threshold;
    }
    
    if (notificationEmail) {
      params.notificationEmail = notificationEmail;
    }
    
    return params;
  }
  
  if (action === 'updateConfig') {
    const params: any = { deviceId: 'auto' };
    
    // EFICIÊNCIA - ANÁLISE ULTRA ROBUSTA
    // Padrões: "0,1", "0.1", "10%", "para 0,1", "em 0.1", "coloque em 0,1"
    
    // 1. Tentar decimal primeiro (0,1 ou 0.1)
    const decimalPatterns = [
      /(?:efici[eê]ncia|eficiencia)[^0-9]{0,20}(\d+)[,.](\d+)/i,
      /(?:para|em|de)\s+(\d+)[,.](\d+)/i,
      /coloqu?e?\s+(?:a\s+efici[eê]ncia\s+)?(?:em|para)\s+(\d+)[,.](\d+)/i,
      /(?:seta?r?|definir|ajustar)\s+(?:a\s+)?(?:efici[eê]ncia\s+)?(?:em|para)\s+(\d+)[,.](\d+)/i,
    ];
    
    let effMatch: RegExpMatchArray | null = null;
    for (const pattern of decimalPatterns) {
      effMatch = msg.match(pattern);
      if (effMatch) {
        params.efficiency = parseFloat(`${effMatch[1]}.${effMatch[2]}`);
        console.log(`📊 Eficiência (decimal): ${params.efficiency}`);
        break;
      }
    }
    
    // 2. Se não encontrou decimal, tentar porcentagem ou inteiro
    if (!effMatch) {
      const percentPatterns = [
        /(?:efici[eê]ncia|eficiencia)[^0-9]{0,20}(\d+)\s*%/i,
        /(?:para|em|de)\s+(\d+)\s*%/i,
        /coloqu?e?\s+(?:a\s+efici[eê]ncia\s+)?(?:em|para)\s+(\d+)\s*%?/i,
        /(?:seta?r?|definir|ajustar)\s+(?:a\s+)?(?:efici[eê]ncia\s+)?(?:em|para)\s+(\d+)\s*%?/i,
      ];
      
      for (const pattern of percentPatterns) {
        effMatch = msg.match(pattern);
        if (effMatch) {
          const val = parseInt(effMatch[1]);
          // Se for maior que 1, assumir porcentagem
          params.efficiency = val > 1 ? val / 100 : val;
          console.log(`📊 Eficiência (${val > 1 ? '%' : 'valor'}): ${params.efficiency}`);
          break;
        }
      }
    }
    
    // INTERVALO DE LEITURA com mais variações
    const intervalPatterns = [
      /intervalo.*?(\d+)/i,
      /(\d+)\s*segundo/i,
      /(?:a\s+)?cada\s+(\d+)\s*(?:segundo|seg|s)/i,
      /ler\s+(?:a\s+)?cada\s+(\d+)/i,
      /frequência\s+de\s+(\d+)/i,
      /frequencia\s+de\s+(\d+)/i,
    ];
    
    for (const pattern of intervalPatterns) {
      const intervalMatch = msg.match(pattern);
      if (intervalMatch) {
        params.readingInterval = parseInt(intervalMatch[1]);
        console.log(`⏱️ Intervalo: ${params.readingInterval}s`);
        break;
      }
    }
    
    // VALOR CALORÍFICO
    const calorificPatterns = [
      /calor[ií]fico[^0-9]{0,20}(\d+(?:[,.]?\d+)?)/i,
      /valor\s+calor[ií]fico\s+(?:de\s+)?(\d+(?:[,.]?\d+)?)/i,
    ];
    
    for (const pattern of calorificPatterns) {
      const calorificMatch = msg.match(pattern);
      if (calorificMatch) {
        params.calorificValue = parseFloat(calorificMatch[1].replace(',', '.'));
        console.log(`🔥 Valor Calorífico: ${params.calorificValue} kWh/m³`);
        break;
      }
    }
    
    return params;
  }
  
  if (action === 'deleteAlarm' || action === 'toggleAlarm') {
    // Extrair ID do alarme com múltiplos padrões
    const idPatterns = [
      /(?:alarme|alerta|id|número|numero)\s*(?:de\s+)?(?:id\s+)?(\d+)/i,
      /(?:o\s+)?(\d+)/i,
      /#(\d+)/i,
    ];
    
    for (const pattern of idPatterns) {
      const match = msg.match(pattern);
      if (match) {
        const ruleId = parseInt(match[1]);
        console.log(`🔢 ID do alarme detectado: ${ruleId}`);
        
        // Para toggle, detectar se é ativar ou desativar
        if (action === 'toggleAlarm') {
          const enable = /ativ(e|ar|a)|lig(e|ar|a)|retom(e|ar|a)/i.test(msg);
          return { ruleId, enable };
        }
        
        return { ruleId };
      }
    }
    
    // Se não encontrou ID mas mencionou "único" ou "existente", marcar para buscar automaticamente
    if (/único|unico|existente|último|ultimo/i.test(msg)) {
      console.log('🔍 Detectado "único/existente" - buscar automaticamente');
      return { ruleId: 'auto', enable: action === 'toggleAlarm' ? /ativ(e|ar|a)|lig(e|ar|a)|retom(e|ar|a)/i.test(msg) : undefined };
    }
    
    console.log('⚠️ ID do alarme não encontrado na mensagem');
    return {};
  }
  
  return {};
}

// Executar ação
export async function executeAction(message: string): Promise<ActionResult> {
  const intent = detectIntent(message);
  if (!intent.isAction || !intent.action) {
    return { success: false, message: 'Não identifiquei uma ação.' };
  }

  const params = extractParams(message, intent.action);
  console.log('📋 Parâmetros extraídos:', JSON.stringify(params, null, 2));

  try {
    switch (intent.action) {
      case 'createAlarm':
        // Validar parâmetros (threshold OU intervalo)
        const hasThreshold = params.threshold !== undefined;
        const hasInterval = params.thresholdMin !== undefined && params.thresholdMax !== undefined;
        
        if (!params.metric || !params.condition || (!hasThreshold && !hasInterval)) {
          console.log('❌ Parâmetros insuficientes:', params);
          return { success: false, message: '❌ Faltam parâmetros. Ex: "Crie um alarme para temperatura acima de 80 graus"' };
        }
        // Buscar device_id automaticamente
        if (params.deviceId === 'auto') {
          try {
            const result = await pool.query('SELECT id FROM devices LIMIT 1');
            if (result.rows.length > 0) {
              params.deviceId = result.rows[0].id;
              console.log('✅ Device ID encontrado:', params.deviceId);
            } else {
              return { success: false, message: '❌ Nenhum dispositivo encontrado no sistema' };
            }
          } catch (error: any) {
            return { success: false, message: `❌ Erro ao buscar dispositivo: ${error.message}` };
          }
        }
        console.log('🚀 Criando alarme com parâmetros:', params);
        const result = await createAlertRule(params);
        console.log('📊 Resultado:', result);
        return result;

      case 'listAlarms':
        return await listAlertRules();

      case 'toggleAlarm':
        // Se ruleId é 'auto', buscar o único alarme ou o último
        if (params.ruleId === 'auto') {
          try {
            const result = await pool.query('SELECT id FROM alert_rules ORDER BY created_at DESC LIMIT 1');
            if (result.rows.length === 0) {
              return { success: false, message: '❌ Nenhum alarme encontrado no sistema' };
            }
            params.ruleId = result.rows[0].id;
            console.log(`✅ Alarme encontrado automaticamente: ID ${params.ruleId}`);
          } catch (error: any) {
            return { success: false, message: `❌ Erro ao buscar alarme: ${error.message}` };
          }
        }
        
        if (!params.ruleId) {
          const list = await listAlertRules();
          return { success: false, message: '❌ Especifique o ID do alarme.\n\n' + list.message };
        }
        return await toggleAlertRule(params.ruleId, params.enable);

      case 'deleteAlarm':
        // Se ruleId é 'auto', buscar o único alarme ou o último
        if (params.ruleId === 'auto') {
          try {
            const result = await pool.query('SELECT id FROM alert_rules ORDER BY created_at DESC LIMIT 1');
            if (result.rows.length === 0) {
              return { success: false, message: '❌ Nenhum alarme encontrado no sistema' };
            }
            params.ruleId = result.rows[0].id;
            console.log(`✅ Alarme encontrado automaticamente: ID ${params.ruleId}`);
          } catch (error: any) {
            return { success: false, message: `❌ Erro ao buscar alarme: ${error.message}` };
          }
        }
        
        if (!params.ruleId) {
          const list = await listAlertRules();
          return { success: false, message: '❌ Especifique o ID do alarme que deseja deletar.\n\n' + list.message };
        }
        return await deleteAlertRule(params.ruleId);

      case 'updateConfig':
        // Buscar device_id automaticamente
        try {
          const result = await pool.query('SELECT id FROM devices LIMIT 1');
          if (result.rows.length > 0) {
            params.deviceId = result.rows[0].id;
          } else {
            return { success: false, message: '❌ Nenhum dispositivo encontrado no sistema' };
          }
        } catch (error: any) {
          return { success: false, message: `❌ Erro ao buscar dispositivo: ${error.message}` };
        }
        return await updateDeviceConfig(params);

      default:
        return { success: false, message: `❌ Ação "${intent.action}" não implementada.` };
    }
  } catch (error: any) {
    return { success: false, message: `❌ Erro: ${error.message}` };
  }
}
