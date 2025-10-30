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
import dotenv from 'dotenv';

dotenv.config();

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;

if (!GOOGLE_API_KEY) {
  throw new Error('GOOGLE_API_KEY não está definida no arquivo .env');
}

// Inicializar cliente Gemini
const genAI = new GoogleGenerativeAI(GOOGLE_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

/**
 * Processa a pergunta do usuário e retorna uma resposta
 */
export async function processUserQuestion(
  userId: string,
  question: string
): Promise<string> {
  try {
    // Detectar período
    const days = detectPeriod(question);

    // Buscar dados relevantes
    const questionLower = question.toLowerCase();
    let context = '';

    // SEMPRE incluir informações básicas do dispositivo e sistema
    context += await getDeviceInfo(userId);
    context += '\n' + await getSystemStats(userId);

    // Sempre buscar dados de consumo do período
    context += '\n' + await getUserConsumptionData(userId, days);

    // Dados adicionais baseados na pergunta
    if (questionLower.includes('alerta') || questionLower.includes('aviso') || questionLower.includes('problema')) {
      context += '\n' + await getUserAlerts(userId, days);
    }

    if (questionLower.includes('hora') || questionLower.includes('horário') || questionLower.includes('período do dia')) {
      context += '\n' + await getHourlyData(userId, days);
    }

    if (questionLower.includes('pico') || questionLower.includes('máximo') || questionLower.includes('maior')) {
      context += '\n' + await getPeakConsumption(userId, days);
    }

    if (questionLower.includes('dia') || questionLower.includes('diário') || questionLower.includes('diária')) {
      context += '\n' + await getDailyData(userId, days);
    }

    if (questionLower.includes('usuário') || questionLower.includes('user') || questionLower.includes('perfil')) {
      context += '\n' + await getUsersInfo(userId);
    }

    // Se a pergunta for sobre dispositivo/configuração, garantir que temos os dados
    if (questionLower.includes('dispositivo') || questionLower.includes('config') || questionLower.includes('sensor') || questionLower.includes('uuid') || questionLower.includes('intervalo')) {
      // Já incluído no início, mas reforçar
      if (!context.includes('INFORMAÇÕES DO DISPOSITIVO')) {
        context = await getDeviceInfo(userId) + '\n' + context;
      }
    }

    // Criar prompt para o Gemini
    const systemPrompt = `Você é um assistente especializado em análise de consumo de gás e energia térmica.
Você tem ACESSO COMPLETO a todos os dados do sistema de monitoramento IoT, incluindo:
- Informações detalhadas do dispositivo (UUID, nome, localização, configurações)
- Todas as leituras de sensores (temperatura, vazão, energia)
- Estatísticas históricas completas
- Alertas e eventos do sistema
- Dados de usuários e perfis
- Consumo por hora, dia, semana e mês
- Picos de consumo e tendências

INSTRUÇÕES:
- Responda em português brasileiro
- Seja claro, objetivo e amigável
- SEMPRE use os dados fornecidos para embasar sua resposta
- Você TEM acesso a todas as informações - nunca diga que não tem acesso
- Formate números com 2 casas decimais
- Use unidades corretas: kWh para energia, m³ para gás, °C para temperatura, L/min para vazão
- Mantenha respostas concisas (máximo 250 palavras)
- Use Markdown para formatação:
  * **Negrito** para valores importantes
  * Listas com - ou números
  * Quebras de linha para melhor legibilidade
  * Emojis quando apropriado (📊 📈 📉 ⚠️ ✅ 🔥 💧 ⚡ 🌡️ 💨 ⚙️)
- Estruture respostas com:
  1. Resposta direta e objetiva
  2. Dados específicos e números
  3. Contexto/comparação (se relevante)
  4. Recomendação ou insight (se aplicável)

IMPORTANTE: Você é um especialista com acesso total ao sistema. Responda com confiança usando os dados fornecidos.`;

    const fullPrompt = `${systemPrompt}

DADOS DO USUÁRIO:
${context}

PERGUNTA:
${question}

Responda de forma clara e objetiva baseando-se nos dados acima.`;

    // Chamar Gemini
    const result = await model.generateContent(fullPrompt);
    const response = result.response;
    const text = response.text();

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
  return [
    'Qual é o status atual do sistema?',
    'Quais são as informações do dispositivo conectado?',
    'Qual é a temperatura atual da água de ida?',
    'Mostre o consumo dos últimos 7 dias',
    'Quais foram os picos de consumo este mês?',
    'Como está o consumo por hora hoje?',
    'Houve algum alerta registrado recentemente?',
    'Qual é a eficiência configurada do sistema?',
    'Quantas leituras foram registradas até agora?',
    'Compare o consumo desta semana com a anterior',
  ];
}
