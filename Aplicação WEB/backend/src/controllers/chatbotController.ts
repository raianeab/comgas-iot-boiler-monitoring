import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { processUserQuestion, generateQuestionSuggestions } from '../services/chatbotService';

/**
 * Processa uma mensagem do usuário
 */
export async function sendMessage(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { message, isVoiceMode } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Usuário não autenticado' });
      return;
    }

    if (!message || typeof message !== 'string' || message.trim() === '') {
      res.status(400).json({ error: 'Mensagem inválida' });
      return;
    }

    console.log(`💬 Chatbot - Usuário ${userId}: ${message}${isVoiceMode ? ' (Modo Voz)' : ''}`);

    // Processar a pergunta
    const reply = await processUserQuestion(userId, message.trim(), isVoiceMode);

    // Verificar se é um gráfico
    if (typeof reply === 'object' && reply.type === 'chart') {
      console.log(`📊 Chatbot - Gráfico: ${reply.title}`);
      res.json({
        success: true,
        ...reply, // Retorna todos os dados do gráfico
        timestamp: new Date().toISOString(),
      });
      return;
    }

    console.log(`🤖 Chatbot - Resposta: ${reply.substring(0, 100)}...`);

    res.json({
      success: true,
      reply,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Erro ao processar mensagem do chatbot:', error);
    res.status(500).json({
      error: 'Erro ao processar sua mensagem. Tente novamente.',
    });
  }
}

/**
 * Retorna sugestões de perguntas
 */
export async function getSuggestions(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Usuário não autenticado' });
      return;
    }

    const suggestions = generateQuestionSuggestions();

    res.json({
      success: true,
      suggestions,
    });
  } catch (error) {
    console.error('Erro ao buscar sugestões:', error);
    res.status(500).json({
      error: 'Erro ao buscar sugestões',
    });
  }
}

/**
 * Health check do serviço
 */
export async function healthCheck(req: AuthRequest, res: Response): Promise<void> {
  try {
    const hasApiKey = !!process.env.GOOGLE_API_KEY;

    res.json({
      success: true,
      status: 'online',
      geminiConfigured: hasApiKey,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Erro no health check:', error);
    res.status(500).json({
      error: 'Erro ao verificar status do chatbot',
    });
  }
}
