import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { getDailyStats } from '../controllers/dailyStatsController';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authenticateToken);

// GET /api/daily-stats - Obter estatísticas do dia
// Query params: date (opcional, formato: YYYY-MM-DD)
router.get('/', getDailyStats);

export default router;
