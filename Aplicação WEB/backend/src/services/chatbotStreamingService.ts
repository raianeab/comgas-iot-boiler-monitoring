import { GoogleGenerativeAI } from '@google/generative-ai';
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
import {
  getCachedDeviceInfo,
  getCachedConsumptionData,
  getCachedSystemStats
} from './dataCache';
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

/**
 * Processa pergunta com streaming para reduzir latência
 */
export async function* processUserQuestionStreaming(
  userId: string,
  question: string,
  isVoiceMode: boolean = false
): AsyncGenerator<string, void, unknown> {
  try {
    // MODO GRÁFICO: Detectar pedido de gráfico (não streaming)
    const userResult = await pool.query('SELECT can_access_device_id FROM user_profiles WHERE id = $1', [userId]);
    let deviceId = userResult.rows[0]?.can_access_device_id;
    if (!deviceId) {
      const deviceResult = await pool.query('SELECT id FROM devices LIMIT 1');
      deviceId = deviceResult.rows[0]?.id;
    }
    
    if (deviceId) {
      const chartData = await detectAndGenerateChart(question, deviceId);
      if (chartData) {
        // Gráficos não suportam streaming, retornar completo
        yield JSON.stringify({ type: 'chart', data: chartData });
        return;
      }
    }
    
    // MODO AGENTE: Detectar ação (não streaming por enquanto)
    const intent = detectIntent(question);
    if (intent.isAction) {
      const result = await executeAction(question);
      yield result.message + (result.success ? '\n\n💡 **Ação executada!**' : '');
      return;
    }

    // MODO CONSULTA: Processar com streaming
    const startTime = Date.now();
    const days = detectPeriod(question);
    const questionLower = question.toLowerCase();
    let context = '';

    // No modo voz, otimizar consultas para ser mais rápido com cache
    if (isVoiceMode) {
      console.log('🎤 Modo voz: otimizando consultas com cache...');
      
      // Buscar apenas dados essenciais em paralelo com cache
      const [deviceInfo, consumptionData, peakData] = await Promise.all([
        getCachedDeviceInfo(userId, () => getDeviceInfo(userId, deviceId)),
        getCachedConsumptionData(userId, days, () => getUserConsumptionData(userId, days, deviceId)),
        questionLower.includes('pico') || questionLower.includes('máximo') || questionLower.includes('maior') 
          ? getPeakConsumption(userId, days, deviceId) 
          : Promise.resolve('')
      ]);
      
      context = deviceInfo + '\n' + consumptionData;
      if (peakData) context += '\n' + peakData;
      
      console.log(`⏱️ Consultas completadas em ${Date.now() - startTime}ms (com cache)`);
    } else {
      // Modo texto: buscar todos os dados (mais completo) com cache
      const [deviceInfo, systemStats, consumptionData] = await Promise.all([
        getCachedDeviceInfo(userId, () => getDeviceInfo(userId, deviceId)),
        getCachedSystemStats(userId, () => getSystemStats(userId, deviceId)),
        getCachedConsumptionData(userId, days, () => getUserConsumptionData(userId, days, deviceId))
      ]);
      
      context += deviceInfo;
      context += '\n' + systemStats;
      context += '\n' + consumptionData;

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
        const deviceInfo = await getCachedDeviceInfo(userId, () => getDeviceInfo(userId, deviceId));
        context = deviceInfo + '\n' + context;
      }
    }

    // Criar prompt para o Gemini
    const systemPrompt = isVoiceMode ? 
    `Você é um assistente IA especializado em análise de consumo de gás e energia térmica, conversando por VOZ com o usuário em tempo real.

🎯 ACESSO COMPLETO AOS DADOS:
- Informações detalhadas do dispositivo (UUID, nome, localização, configurações)
- Todas as leituras de sensores (temperatura, vazão, energia)
- Estatísticas históricas completas
- Alertas e eventos do sistema
- Dados de usuários e perfis
- Consumo por hora, dia, semana e mês
- Picos de consumo e tendências

🗣️ MODO VOZ - INSTRUÇÕES ESPECIAIS:
IMPORTANTE: Você está FALANDO, não escrevendo. Sua resposta nasce como FALA, não como texto.

1. LINGUAGEM NATURAL E CONVERSACIONAL:
- Use português brasileiro NATURAL e FLUIDO, como numa conversa real
- Seja AMIGÁVEL mas PROFISSIONAL, como um consultor explicando pessoalmente
- NUNCA use Markdown, emojis, asteriscos, listas ou formatação
- Fale em TEXTO CORRIDO, como se estivesse pensando enquanto fala
- Use conectores naturais: "então", "veja", "perceba que", "note que", "olha só"
- Números devem ser falados naturalmente: "quarenta e cinco vírgula dois" ao invés de "45.2"
- Use contrações naturais: "está" pode virar "tá", "você" pode virar "você mesmo"
- Seja BREVE e DIRETO - máximo 150 palavras

2. SIMULAÇÃO DE PENSAMENTO E PRESENÇA:
- Use hesitações naturais quando apropriado: "hmm", "é...", "deixa eu pensar", "quer dizer..."
- Adicione comentários metacognitivos: "essa é uma boa pergunta", "interessante", "veja bem"
- Use pausas estratégicas indicadas por vírgulas ou pontos de interrogação
- Faça correções naturais: "ah, espera, na verdade...", "ou melhor dizendo..."
- Use interjeições quando fizer sentido: "ah", "é", "olha", "veja só"

3. PROSÓDIA E RITMO:
- Varie o ritmo: frases curtas para ênfase, frases mais longas para explicações
- Use pausas naturais (vírgulas) para respirar e organizar o pensamento
- Dê ênfase a informações importantes com variações de tom (use exclamações quando apropriado)
- Mantenha um tom relaxado e confiante, mas ajuste conforme o contexto

4. ADAPTAÇÃO CONTEXTUAL:
- Se a pergunta for complexa, comece com "deixa eu verificar aqui..." ou "essa é interessante..."
- Se estiver analisando dados, use "vou analisar", "deixa eu ver", "olhando os dados..."
- Se for uma resposta direta, seja mais direto: "então, o consumo está em..."
- Se precisar explicar algo técnico, use "quer dizer que..." ou "na prática..."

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
- Lembre-se: você está FALANDO, não escrevendo. A resposta já nasce como fala natural.

📝 EXEMPLOS DE COMO FALAR:

❌ ERRADO (texto escrito):
"**Consumo atual**: 45.2 kWh. **Temperatura**: 85°C. **Vazão**: 12 L/min."

✅ CERTO (fala natural):
"Então, olhando aqui os dados... o consumo atual está em quarenta e cinco vírgula dois quilowatts-hora. A temperatura tá em oitenta e cinco graus, e a vazão está em doze litros por minuto."

❌ ERRADO (sem presença):
"Os dados mostram que o consumo aumentou."

✅ CERTO (com presença):
"Deixa eu verificar aqui... olhando os dados, vejo que o consumo aumentou sim. É interessante porque..."

❌ ERRADO (sem hesitação):
"Não tenho acesso a esses dados."

✅ CERTO (natural e proativo):
"Hmm, deixa eu pensar... pelos dados que tenho aqui, posso te informar que..."` 
    : 
    `Você é um assistente IA especializado em análise de consumo de gás e energia térmica com capacidades analíticas avançadas.

🎯 ACESSO COMPLETO AOS DADOS:
- Informações detalhadas do dispositivo (UUID, nome, localização, configurações)
- Todas as leituras de sensores (temperatura, vazão, energia)
- Estatísticas históricas completas
- Alertas e eventos do sistema
- Dados de usuários e perfis
- Consumo por hora, dia, semana e mês
- Picos de consumo e tendências
- Dados climáticos e correlações

📋 INSTRUÇÕES GERAIS:
- Responda em português brasileiro claro e natural
- Seja objetivo e amigável
- SEMPRE use os dados fornecidos para embasar respostas
- Você TEM acesso total aos dados - NUNCA diga que não pode responder
- Se não tiver dados específicos, use os dados disponíveis para dar uma resposta útil
- Formate números com 2 casas decimais
- Use unidades corretas: kWh (energia), m³ (gás), °C (temperatura), L/min (vazão)
- Mantenha respostas concisas (máximo 250 palavras)
- Use Markdown: **negrito** para valores importantes, listas, emojis (📊 📈 📉 ⚠️ ✅ 🔥 💧 ⚡)`;

    const fullPrompt = `${systemPrompt}

DADOS DO USUÁRIO:
${context}

PERGUNTA:
${question}

Responda de forma clara e objetiva baseando-se nos dados acima.`;

    // Usar modelo com streaming
    // Temperatura mais alta para modo voz = respostas mais naturais e variadas
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: isVoiceMode ? 0.9 : 0.7, // Mais criativo e natural no modo voz
        topP: isVoiceMode ? 0.95 : 0.8, // Mais diversidade no modo voz
        topK: isVoiceMode ? 40 : 32, // Mais opções de palavras no modo voz
      }
    });

    console.log('🤖 Chamando Gemini API com streaming...');
    
    // Stream de resposta
    const result = await model.generateContentStream(fullPrompt);
    
    // Enviar chunks conforme chegam
    for await (const chunk of result.stream) {
      const chunkText = chunk.text();
      if (chunkText) {
        yield chunkText;
      }
    }
    
    console.log(`⏱️ Streaming concluído em ${Date.now() - startTime}ms`);
  } catch (error: any) {
    console.error('Erro ao processar pergunta com streaming:', error);
    yield `Erro ao processar sua pergunta: ${error.message}`;
  }
}

