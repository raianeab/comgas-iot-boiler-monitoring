import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { processUserQuestion, generateQuestionSuggestions } from '../services/chatbotService';
import { processUserQuestionStreaming } from '../services/chatbotStreamingService';
import { AuthenticationError } from '../utils/errors';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Processa uma mensagem do usuário
 * ✅ Validação aplicada via middleware validateRequest(chatbotMessageSchema)
 */
export const sendMessage = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  // ✅ req.body já foi validado pelo middleware Zod
  const { message, isVoiceMode } = req.body;
  const userId = req.user?.userId;

  if (!userId) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  console.log(`💬 Chatbot - Usuário ${userId}: ${message}${isVoiceMode ? ' (Modo Voz)' : ''}`);

  // Processar a pergunta
  const reply = await processUserQuestion(userId, message.trim(), isVoiceMode);

  // Verificar se é um gráfico
  if (typeof reply === 'object' && reply.type === 'chart') {
    console.log(`📊 Chatbot - Gráfico: ${reply.title}`);
    res.json({
      success: true,
      ...reply,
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
});

/**
 * Retorna sugestões de perguntas
 */
export const getSuggestions = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user?.userId;

  if (!userId) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  const suggestions = generateQuestionSuggestions();

  res.json({
    success: true,
    suggestions,
  });
});

/**
 * Processa uma mensagem do usuário com streaming (para reduzir latência)
 * ✅ Validação aplicada via middleware validateRequest(chatbotMessageSchema)
 */
export const sendMessageStreaming = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  // ✅ req.body já foi validado pelo middleware Zod
  const { message, isVoiceMode } = req.body;
  const userId = req.user?.userId;

  if (!userId) {
    throw new AuthenticationError('Usuário não autenticado');
  }

    console.log(`💬 Chatbot Streaming - Usuário ${userId}: ${message}${isVoiceMode ? ' (Modo Voz)' : ''}`);

    // Configurar headers para SSE (Server-Sent Events)
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Desabilitar buffering no nginx

    // Enviar evento de início
    res.write(`data: ${JSON.stringify({ type: 'start', timestamp: new Date().toISOString() })}\n\n`);

    let fullResponse = '';

    try {
      // Processar com streaming
      for await (const chunk of processUserQuestionStreaming(userId, message.trim(), isVoiceMode)) {
        // Verificar se é um objeto (gráfico)
        try {
          const parsed = JSON.parse(chunk);
          if (parsed.type === 'chart') {
            res.write(`data: ${JSON.stringify({ type: 'chart', data: parsed.data, timestamp: new Date().toISOString() })}\n\n`);
            return;
          }
        } catch (e) {
          // Não é JSON, continuar como texto
        }

        fullResponse += chunk;
        // Enviar chunk para o cliente
        res.write(`data: ${JSON.stringify({ type: 'chunk', text: chunk, timestamp: new Date().toISOString() })}\n\n`);
      }

      // Enviar evento de fim
      res.write(`data: ${JSON.stringify({ type: 'end', fullText: fullResponse, timestamp: new Date().toISOString() })}\n\n`);
      res.end();
    } catch (error: any) {
      console.error('Erro no streaming:', error);
      res.write(`data: ${JSON.stringify({ type: 'error', error: error.message, timestamp: new Date().toISOString() })}\n\n`);
      res.end();
    }
});

/**
 * Health check do serviço
 */
export const healthCheck = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const hasApiKey = !!process.env.GOOGLE_API_KEY;

  res.json({
    success: true,
    status: 'online',
    geminiConfigured: hasApiKey,
    timestamp: new Date().toISOString(),
  });
});
