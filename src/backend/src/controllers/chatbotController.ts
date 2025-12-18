/**
 * Controllers do Chatbot
 * 
 * Gerencia interações com o chatbot inteligente que permite aos usuários
 * fazer perguntas sobre dados do sistema em linguagem natural.
 * 
 * O chatbot usa Google Gemini AI para processar perguntas e pode:
 * - Responder perguntas sobre dados históricos
 * - Gerar gráficos dinamicamente
 * - Fornecer insights sobre consumo e eficiência
 * 
 * Suporta dois modos:
 * - Modo normal: resposta completa de uma vez
 * - Modo streaming: resposta em tempo real (SSE) para melhor UX
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { processUserQuestion, generateQuestionSuggestions } from '../services/chatbotService';
import { processUserQuestionStreaming } from '../services/chatbotStreamingService';
import { AuthenticationError } from '../utils/errors';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Processa uma mensagem do usuário e retorna resposta do chatbot
 * 
 * A resposta pode ser texto simples ou um objeto de gráfico se o usuário
 * solicitar visualização de dados.
 * 
 * @note Validação de entrada é feita pelo middleware validateRequest
 * @note Modo voz pode alterar o formato da resposta para melhor TTS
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
 * Retorna sugestões de perguntas para ajudar o usuário
 * 
 * Fornece exemplos de perguntas que o chatbot pode responder,
 * facilitando a descoberta de funcionalidades.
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
 * Processa mensagem com streaming usando Server-Sent Events (SSE)
 * 
 * Envia resposta em chunks conforme é gerada, reduzindo latência percebida.
 * Útil para respostas longas onde o usuário não precisa esperar a resposta completa.
 * 
 * @note Usa SSE (text/event-stream) para streaming unidirecional
 * @note Suporta gráficos - se detectado, envia objeto completo
 */
export const sendMessageStreaming = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  // ✅ req.body já foi validado pelo middleware Zod
  const { message, isVoiceMode } = req.body;
  const userId = req.user?.userId;

  if (!userId) {
    throw new AuthenticationError('Usuário não autenticado');
  }

    console.log(`💬 Chatbot Streaming - Usuário ${userId}: ${message}${isVoiceMode ? ' (Modo Voz)' : ''}`);

    /**
     * Configurar headers para Server-Sent Events (SSE)
     * 
     * SSE permite enviar dados do servidor para o cliente em tempo real
     * sem necessidade de polling ou WebSockets.
     */
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache'); // Previne cache de proxies
    res.setHeader('Connection', 'keep-alive'); // Mantém conexão aberta
    res.setHeader('X-Accel-Buffering', 'no'); // Desabilita buffering no nginx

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
 * Health check do serviço de chatbot
 * 
 * Verifica se o serviço está operacional e se a API do Gemini está configurada.
 * Útil para monitoramento e debugging.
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
