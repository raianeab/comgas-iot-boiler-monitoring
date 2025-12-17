/**
 * Rotas do Chatbot
 * 
 * Define endpoints para interação com o chatbot inteligente.
 * O chatbot permite que usuários façam perguntas em linguagem natural
 * sobre dados do sistema e recebam respostas ou gráficos dinamicamente.
 * 
 * Todas as rotas requerem autenticação e têm rate limiting para
 * prevenir abuso do serviço de IA.
 */

import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { sendMessage, sendMessageStreaming, getSuggestions, healthCheck } from '../controllers/chatbotController';
import { validateRequest, chatbotMessageSchema } from '../utils/validationSchemas';
import { chatbotLimiter } from '../middleware/rateLimitMiddleware';

const router = Router();

/**
 * POST /api/chatbot/message
 * 
 * Envia mensagem ao chatbot e recebe resposta completa.
 * Resposta pode ser texto ou objeto de gráfico se solicitado.
 * 
 * @note Rate limiting: 30 mensagens por minuto
 * @note Validação: chatbotMessageSchema (max 2000 caracteres)
 */
router.post('/message', authenticateToken, chatbotLimiter, validateRequest(chatbotMessageSchema), sendMessage);

/**
 * POST /api/chatbot/message-stream
 * 
 * Envia mensagem com streaming usando Server-Sent Events (SSE).
 * Resposta é enviada em chunks conforme é gerada, reduzindo latência percebida.
 * 
 * @note Rate limiting: 30 mensagens por minuto
 * @note Usa SSE (text/event-stream) para streaming unidirecional
 */
router.post('/message-stream', authenticateToken, chatbotLimiter, validateRequest(chatbotMessageSchema), sendMessageStreaming);

/**
 * GET /api/chatbot/suggestions
 * 
 * Retorna sugestões de perguntas para ajudar usuários a descobrir
 * funcionalidades do chatbot.
 */
router.get('/suggestions', authenticateToken, getSuggestions);

/**
 * GET /api/chatbot/health
 * 
 * Health check do serviço de chatbot.
 * Verifica se API do Gemini está configurada e operacional.
 */
router.get('/health', authenticateToken, healthCheck);

export default router;
