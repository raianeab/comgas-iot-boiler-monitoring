import { GoogleGenerativeAI } from '@google/generative-ai';
import { getUserConsumptionData, getUserAlerts, detectPeriod } from './dataRetriever';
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

    // Sempre buscar dados de consumo
    context += await getUserConsumptionData(userId, days);

    // Se mencionar alertas, buscar também
    if (questionLower.includes('alerta') || questionLower.includes('aviso') || questionLower.includes('problema')) {
      context += '\n' + await getUserAlerts(userId, days);
    }

    // Criar prompt para o Gemini
    const systemPrompt = `Você é um assistente especializado em análise de consumo de gás e energia térmica.
Você ajuda usuários a entender seus dados de consumo de forma clara e objetiva.

INSTRUÇÕES:
- Responda em português brasileiro
- Seja claro, objetivo e amigável
- Use os dados fornecidos para embasar sua resposta
- Formate números com 2 casas decimais
- Use unidades corretas: kWh para energia, m³ para gás, °C para temperatura, L/min para vazão
- Se não houver dados suficientes, seja honesto e explique
- Mantenha respostas concisas (máximo 200 palavras)
- Use Markdown para formatação:
  * **Negrito** para valores importantes
  * Listas com - ou números
  * Quebras de linha para melhor legibilidade
  * Emojis quando apropriado (📊 📈 📉 ⚠️ ✅ 🔥 💧 ⚡)
- Estruture respostas com:
  1. Resposta direta
  2. Dados específicos
  3. Contexto/comparação (se relevante)
  4. Recomendação (se aplicável)`;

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
    'Houve algum alerta registrado hoje?',
    'Qual é a temperatura atual da água de ida?',
    'Quantos metros cúbicos de gás já foram consumidos neste mês?',
    'Em que dia ocorreu o maior consumo de gás neste mês?',
    'Como o consumo deste mês se compara ao do mês anterior?',
    'O consumo aumentou ou diminuiu nesta semana?',
  ];
}
