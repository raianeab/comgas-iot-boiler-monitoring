import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { sendMessage, getSuggestions, healthCheck } from '../controllers/chatbotController';

const router = Router();

/**
 * POST /api/chatbot/message
 * Envia uma mensagem para o chatbot
 */
router.post('/message', authenticateToken, sendMessage);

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
