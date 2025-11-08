import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { sendMessage, sendMessageStreaming, getSuggestions, healthCheck } from '../controllers/chatbotController';
import { validateRequest, chatbotMessageSchema } from '../utils/validationSchemas';
import { chatbotLimiter } from '../middleware/rateLimitMiddleware';

const router = Router();

/**
 * POST /api/chatbot/message
 * Envia uma mensagem para o chatbot
 * ✅ Validação: chatbotMessageSchema
 * ✅ Rate Limiting: 30 mensagens por minuto
 */
router.post('/message', authenticateToken, chatbotLimiter, validateRequest(chatbotMessageSchema), sendMessage);

/**
 * POST /api/chatbot/message-stream
 * Envia uma mensagem para o chatbot com streaming (reduz latência)
 * ✅ Validação: chatbotMessageSchema
 * ✅ Rate Limiting: 30 mensagens por minuto
 */
router.post('/message-stream', authenticateToken, chatbotLimiter, validateRequest(chatbotMessageSchema), sendMessageStreaming);

/**
 * GET /api/chatbot/suggestions
 * Retorna sugestões de perguntas
 */
router.get('/suggestions', authenticateToken, getSuggestions);

/**
 * GET /api/chatbot/health
 * Verifica status do serviço
 */
router.get('/health', authenticateToken, healthCheck);

export default router;
