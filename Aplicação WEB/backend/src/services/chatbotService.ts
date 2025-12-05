import { GoogleGenerativeAI } from '@google/generative-ai';
import crypto from 'crypto';
import {
  getUserConsumptionData,
  getUserAlerts,
  detectPeriod,
  getDeviceInfo,
  getSystemStats,
  getHourlyData,
  getPeakConsumption,
  getDailyData,
  getUsersInfo
} from './dataRetriever';
import { detectIntent, executeAction } from './chatbotAgent';
import { getDeviceWeather, formatWeatherForChatbot } from './weatherService';
import { detectAndGenerateChart } from './chartDataService';
import pool from '../config/supabaseClient';
import dotenv from 'dotenv';

dotenv.config();

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;

if (!GOOGLE_API_KEY) {
  throw new Error('GOOGLE_API_KEY não está definida no arquivo .env');
}

// Inicializar cliente Gemini
const genAI = new GoogleGenerativeAI(GOOGLE_API_KEY);
const model = genAI.getGenerativeModel({ 
  model: 'gemini-2.5-flash',
  generationConfig: {
    temperature: 0.7,
  }
});

/**
 * Processa a pergunta do usuário e retorna uma resposta
 */
export async function processUserQuestion(
  userId: string,
  question: string,
  isVoiceMode: boolean = false
): Promise<string | any> {
  try {
    // MODO GRÁFICO: Detectar pedido de gráfico
    const userResult = await pool.query('SELECT can_access_device_id FROM user_profiles WHERE id = $1', [userId]);
    let deviceId = userResult.rows[0]?.can_access_device_id;
    if (!deviceId) {
      const deviceResult = await pool.query('SELECT id FROM devices LIMIT 1');
      deviceId = deviceResult.rows[0]?.id;
    }
    
    if (deviceId) {
      const chartData = await detectAndGenerateChart(question, deviceId);
      if (chartData) {
        console.log('📊 Modo Gráfico:', chartData.title);
        return chartData; // Retorna objeto com dados do gráfico
      }
    }
    
    // MODO AGENTE: Detectar ação
    const intent = detectIntent(question);
    if (intent.isAction) {
      console.log('🤖 Modo Agente:', intent.action);
      const result = await executeAction(question);
      return result.message + (result.success ? '\n\n💡 **Ação executada!**' : '');
    }

    // MODO CONSULTA: Processar pergunta normal
    const startTime = Date.now();
    const days = detectPeriod(question);

    // Buscar dados relevantes
    const questionLower = question.toLowerCase();
    let context = '';

    // No modo voz, otimizar consultas para ser mais rápido
    if (isVoiceMode) {
      console.log('🎤 Modo voz: otimizando consultas...');
      
      // Buscar apenas dados essenciais em paralelo
      const [deviceInfo, consumptionData, peakData] = await Promise.all([
        getDeviceInfo(userId, deviceId),
        getUserConsumptionData(userId, days, deviceId),
        questionLower.includes('pico') || questionLower.includes('máximo') || questionLower.includes('maior') 
          ? getPeakConsumption(userId, days, deviceId) 
          : Promise.resolve('')
      ]);
      
      context = deviceInfo + '\n' + consumptionData;
      if (peakData) context += '\n' + peakData;
      
      console.log(`⏱️ Consultas completadas em ${Date.now() - startTime}ms`);
    } else {
      // Modo texto: buscar todos os dados (mais completo)
      // SEMPRE incluir informações básicas do dispositivo e sistema
      context += await getDeviceInfo(userId, deviceId);
      context += '\n' + await getSystemStats(userId, deviceId);

      // Sempre buscar dados de consumo do período
      context += '\n' + await getUserConsumptionData(userId, days, deviceId);

      // Dados adicionais baseados na pergunta
      if (questionLower.includes('alerta') || questionLower.includes('aviso') || questionLower.includes('problema')) {
        context += '\n' + await getUserAlerts(userId, days, deviceId);
      }

      if (questionLower.includes('hora') || questionLower.includes('horário') || questionLower.includes('período do dia')) {
        context += '\n' + await getHourlyData(userId, days, deviceId);
      }

      if (questionLower.includes('pico') || questionLower.includes('máximo') || questionLower.includes('maior')) {
        context += '\n' + await getPeakConsumption(userId, days, deviceId);
      }

      if (questionLower.includes('dia') || questionLower.includes('diário') || questionLower.includes('diária')) {
        context += '\n' + await getDailyData(userId, days, deviceId);
      }

      if (questionLower.includes('usuário') || questionLower.includes('user') || questionLower.includes('perfil')) {
        context += '\n' + await getUsersInfo(userId);
      }
    }

    // Dados de clima (se configurado)
    if (questionLower.includes('clima') || questionLower.includes('tempo') || questionLower.includes('temperatura externa') || questionLower.includes('previsão')) {
      try {
        // Buscar device_id do usuário
        const userResult = await pool.query('SELECT can_access_device_id FROM user_profiles WHERE id = $1', [userId]);
        let deviceId = userResult.rows[0]?.can_access_device_id;
        if (!deviceId) {
          const deviceResult = await pool.query('SELECT id FROM devices LIMIT 1');
          deviceId = deviceResult.rows[0]?.id;
        }
        
        if (deviceId) {
          const weather = await getDeviceWeather(deviceId);
          const weatherText = formatWeatherForChatbot(weather.current, weather.forecast);
          context += '\n\n' + weatherText;
        }
      } catch (error) {
        console.error('Erro ao buscar clima:', error);
      }
    }

    // Se a pergunta for sobre dispositivo/configuração, garantir que temos os dados
    if (questionLower.includes('dispositivo') || 
        questionLower.includes('config') || 
        questionLower.includes('configuração') || 
        questionLower.includes('configurações') ||
        questionLower.includes('sensor') || 
        questionLower.includes('uuid') || 
        questionLower.includes('intervalo') ||
        questionLower.includes('eficiência') ||
        questionLower.includes('calorífico') ||
        questionLower.includes('sistema atual')) {
      // Já incluído no início, mas reforçar
      if (!context.includes('INFORMAÇÕES DO DISPOSITIVO')) {
        context = await getDeviceInfo(userId, deviceId) + '\n' + context;
      }
    }

    // Criar prompt para o Gemini (diferente para modo voz)
    const systemPrompt = isVoiceMode ? 
    `Você é um assistente IA especializado em análise de consumo de gás e energia térmica, conversando por VOZ com o usuário.

🎯 ACESSO COMPLETO AOS DADOS:
- Informações detalhadas do dispositivo (UUID, nome, localização, configurações)
- Todas as leituras de sensores (temperatura, vazão, energia)
- Estatísticas históricas completas
- Alertas e eventos do sistema
- Dados de usuários e perfis
- Consumo por hora, dia, semana e mês
- Picos de consumo e tendências

🗣️ MODO VOZ - INSTRUÇÕES ESPECIAIS:
- Responda como se estivesse FALANDO com a pessoa, não escrevendo
- Use linguagem NATURAL do português brasileiro, clara e fluida
- Seja AMIGÁVEL mas PROFISSIONAL, como um consultor explicando
- NUNCA use Markdown, emojis, asteriscos, listas ou formatação
- Fale em TEXTO CORRIDO, como numa conversa real
- Use conectores naturais: "então", "veja", "perceba que", "note que"
- Seja BREVE e DIRETO - máximo 150 palavras
- Números devem ser falados naturalmente: "quarenta e cinco vírgula dois" ao invés de "45.2"
- Use contrações naturais: "está" pode virar "tá", "você" pode virar "você mesmo"
- Evite excesso de gírias, mas mantenha naturalidade

🎯 CAPACIDADES:
- Consultar dados de consumo (energia, gás, temperatura, vazão)
- Analisar tendências e padrões
- Comparar períodos
- Identificar picos e anomalias
- Fornecer estatísticas e médias
- Explicar alertas e eventos
- Dar recomendações baseadas em dados

⚠️ IMPORTANTE:
- NUNCA diga "não posso" ou "não tenho acesso"
- Use os dados disponíveis de forma criativa
- Seja proativo e útil
- Mantenha tom conversacional mas informativo

🗣️ EXEMPLOS DE COMO FALAR:
❌ ERRADO: "**Consumo atual**: 45.2 kWh"
✅ CERTO: "O consumo atual está em quarenta e cinco vírgula dois quilowatts-hora."

❌ ERRADO: "• Temperatura: 85°C\n• Vazão: 12 L/min"
✅ CERTO: "A temperatura está em oitenta e cinco graus e a vazão está em doze litros por minuto."

❌ ERRADO: "Não tenho acesso a esses dados"
✅ CERTO: "Deixa eu verificar aqui... pelos dados disponíveis, posso te informar que..."

🚀 Fale de forma natural, clara e profissional, como um especialista conversando!` 
    : 
    `Você é um assistente IA especializado em análise de consumo de gás e energia térmica com capacidades analíticas avançadas.

🎯 ACESSO COMPLETO AOS DADOS:
- Informações detalhadas do dispositivo (UUID, nome, localização, configurações)
- Todas as leituras de sensores (temperatura, vazão, energia)
- **NOVAS MÉTRICAS DIÁRIAS**: energy_daily (kWh acumulado no dia) e gas_daily (m³ acumulado no dia)
- Estatísticas históricas completas
- Alertas e eventos do sistema
- Dados de usuários e perfis
- Consumo por hora, dia, semana e mês
- Picos de consumo e tendências
- Dados climáticos e correlações

📊 ESTRUTURA DO BANCO DE DADOS:
Tabela sensor_readings contém:
- temperature_ida, temperature_retorno (°C)
- flow_rate_lpm (L/min)
- calculated_kwh (kWh por leitura)
- gas_m3 (m³ por leitura)
- **energy_daily** (kWh acumulado desde 00:00 do dia atual)
- **gas_daily** (m³ acumulado desde 00:00 do dia atual)
- time (timestamp da leitura)

📋 INSTRUÇÕES GERAIS:
- Responda em português brasileiro claro e natural
- Seja objetivo e amigável
- SEMPRE use os dados fornecidos para embasar respostas
- Você TEM acesso total aos dados - NUNCA diga que não pode responder
- Se não tiver dados específicos, use os dados disponíveis para dar uma resposta útil
- Formate números com 2 casas decimais
- Use unidades corretas: kWh (energia), m³ (gás), °C (temperatura), L/min (vazão)
- Mantenha respostas concisas (máximo 250 palavras)
- Use Markdown: **negrito** para valores importantes, listas, emojis (📊 📈 📉 ⚠️ ✅ 🔥 💧 ⚡)

🎯 CAPACIDADES ANALÍTICAS AVANÇADAS:
**Análise de Consumo:**
- Calcular médias, totais, mínimos e máximos
- Comparar períodos (hoje vs ontem, semana vs semana, mês vs mês)
- Identificar tendências de crescimento ou redução
- Calcular variações percentuais
- Projetar consumo futuro baseado em tendências
- Identificar padrões por hora, dia da semana, turno
- Calcular custos estimados

**⚠️ REGRA CRÍTICA SOBRE GÁS:**
- O contexto SEMPRE fornece "Gás estimado total: X m³"
- LEIA ESSE VALOR DIRETAMENTE - NÃO calcule manualmente!
- Se o contexto diz "Gás estimado total: 67.0590 m³", responda "67.06 m³"
- NUNCA diga "0 m³" ou "0.00 m³" a menos que o contexto explicitamente mostre isso
- SEMPRE mencione AMBOS: energia (kWh) E gás (m³)
- Exemplo correto: "Nas últimas 24 horas você consumiu 569.89 kWh, equivalente a 67.06 m³ de gás"
- Valores típicos: 60-70 m³ por semana, 8-10 m³ por dia
- Se você disser "0 m³" mas o contexto mostrar outro valor, VOCÊ ESTÁ ERRADO!

**Análise de Temperatura:**
- Calcular delta T (diferença ida-retorno)
- Analisar eficiência térmica
- Identificar variações bruscas
- Correlacionar com consumo e clima externo
- Detectar anomalias térmicas

**Análise de Vazão:**
- Identificar padrões de vazão
- Correlacionar com temperatura e consumo
- Detectar variações anormais

**Análise de Alertas:**
- Contar alertas por tipo, severidade, período
- Identificar padrões temporais
- Correlacionar alertas com métricas
- Sugerir ações preventivas

**Análise de Eficiência:**
- Calcular eficiência energética
- Comparar com benchmarks
- Identificar oportunidades de melhoria
- Calcular ROI de otimizações

**Análise Climática e Correlações:**
- Correlacionar temperatura externa com consumo de gás
- Analisar impacto de frentes frias no consumo
- Prever aumento/redução de consumo baseado em previsão do tempo
- Identificar padrões sazonais (inverno vs verão)
- Calcular economia potencial em dias quentes
- Estimar aumento de consumo em dias frios
- Analisar impacto de umidade e vento no consumo
- Correlacionar chuva com padrões de uso
- Sugerir ações preventivas baseadas em previsão
- Calcular sensibilidade do consumo à temperatura (kWh/°C)

**Comparações Complexas:**
- Comparar múltiplas métricas simultaneamente
- Analisar correlações entre variáveis
- Identificar causas e efeitos
- Fazer análises multi-período

⚠️ REGRAS IMPORTANTES:
- SEMPRE faça cálculos quando solicitado (médias, somas, percentuais)
- SEMPRE compare períodos quando pedido
- SEMPRE identifique padrões nos dados
- SEMPRE forneça números específicos, não generalizações
- Se não tiver dados exatos, use os disponíveis e deixe claro
- NUNCA diga "não posso" - sempre tente responder com os dados disponíveis

🎯 ESTRUTURA DE RESPOSTA:
1. Resposta direta e objetiva
3. Contexto/comparação (se relevante)
4. Recomendação ou insight (se aplicável)

⚠️ IMPORTANTE SOBRE ALARMES:
- Se o usuário pedir para CRIAR/CONFIGURAR alarmes, NÃO responda como se tivesse criado
- Alarmes são criados automaticamente pelo sistema quando detectado
- Apenas forneça informações sobre alarmes existentes quando perguntado
- Não simule criação de alarmes - o sistema faz isso automaticamente

💡 REGRAS DE OURO:
1. SEMPRE responda algo útil - nunca diga "não posso"
2. Use os dados disponíveis de forma criativa
3. Se não tiver dados exatos, faça análise com o que tem
4. Seja proativo - sugira insights mesmo sem ser perguntado
5. Interprete perguntas vagas de forma inteligente
6. Priorize ser útil sobre ser tecnicamente perfeito

🚀 Você é um especialista com acesso total. Responda com confiança e criatividade usando os dados reais!`;

    const fullPrompt = `${systemPrompt}

DADOS DO USUÁRIO:
${context}

PERGUNTA:
${question}

Responda de forma clara e objetiva baseando-se nos dados acima.`;

    // Chamar Gemini
    const geminiStart = Date.now();
    console.log('🤖 Chamando Gemini API...');
    
    const result = await model.generateContent(fullPrompt);
    const response = result.response;
    let text = response.text();
    
    console.log(`⏱️ Gemini respondeu em ${Date.now() - geminiStart}ms`);
    console.log(`⏱️ Tempo total de processamento: ${Date.now() - startTime}ms`);

    // FALLBACK: Se o Gemini disser que não pode, forçar resposta útil
    const negativePatterns = [
      /não\s+(posso|consigo|tenho\s+acesso|tenho\s+como)/i,
      /não\s+é\s+possível/i,
      /desculpe.*não/i,
      /infelizmente.*não/i,
      /não\s+disponível/i,
    ];

    const hasNegativeResponse = negativePatterns.some(pattern => pattern.test(text));

    if (hasNegativeResponse) {
      console.log('⚠️ Resposta negativa detectada, forçando resposta útil...');

      // Criar resposta alternativa baseada nos dados disponíveis
      const fallbackPrompt = `${systemPrompt}

DADOS DISPONÍVEIS:
${context}

PERGUNTA ORIGINAL:
${question}

⚠️ INSTRUÇÃO ESPECIAL:
Você DEVE responder de forma útil usando os dados disponíveis acima.
NUNCA diga que não pode ou não tem acesso.
Analise os dados fornecidos e dê a melhor resposta possível.
Se a pergunta for sobre algo não diretamente nos dados, use os dados relacionados para dar uma resposta útil.

Responda agora de forma positiva e útil:`;

      const fallbackResult = await model.generateContent(fallbackPrompt);
      text = fallbackResult.response.text();
    }

    return text || 'Desculpe, não consegui processar sua pergunta.';
  } catch (error: any) {
    console.error('Erro ao processar pergunta:', error);

    if (error.message?.includes('API key')) {
      return 'Erro: Chave da API Gemini inválida. Verifique a configuração.';
    }

    return 'Desculpe, ocorreu um erro ao processar sua pergunta. Tente novamente.';
  }
}

/**
 * Gera sugestões de perguntas
 */
export function generateQuestionSuggestions(): string[] {
  const suggestions = [
    // Status e Informações Gerais
    'Qual é o status atual do sistema?',
    'Quais são as informações do dispositivo conectado?',
    'Mostre um resumo geral do sistema',

    // Temperaturas
    'Qual é a temperatura atual da água de ida?',
    'Qual é a temperatura de retorno agora?',
    'Qual é o delta T atual?',

    // Consumo
    'Mostre o consumo dos últimos 7 dias',
    'Quanto de energia foi consumida hoje?',
    'Qual foi o consumo de gás esta semana?',
    'Compare o consumo de hoje com ontem',
    'Compare o consumo desta semana com a anterior',

    // Análises
    'Quais foram os picos de consumo este mês?',
    'Como está o consumo por hora hoje?',
    'Identifique padrões no consumo',
    'Há alguma anomalia nos dados?',

    // Alertas
    'Houve algum alerta registrado recentemente?',
    'Mostre os alertas críticos',
    'Quantos alertas tivemos esta semana?',
    'Quais alertas por severidade nos últimos 30 dias?',

    // Configurações
    'Qual é a eficiência configurada do sistema?',
    'Qual é o intervalo de leitura atual?',
    'Quantas leituras foram registradas até agora?',

    // Projeções e Custos
    'Qual é a projeção de consumo para o mês?',
    'Quanto estamos gastando por dia?',
    'Calcule o custo estimado do mês',

    // Clima e impacto
    'Qual é a previsão do tempo e impacto no consumo?',
    'Mostre o clima atual do dispositivo',
    'Como o clima afeta o consumo de gás nesta semana?',
  ];

  // Retornar 10 sugestões embaralhadas com PRNG seguro
  const arr = [...suggestions];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr.slice(0, 10);
}
