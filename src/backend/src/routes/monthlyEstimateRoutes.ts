/**
 * Rotas de Estimativa Mensal
 * 
 * Endpoints para calcular estimativa de custo mensal:
 * - GET /api/monthly-estimate: Obter estimativa mensal baseada em dias anteriores
 */

import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { requireAdminOrEngineer } from '../middleware/accessControlMiddleware';
import { getMonthlyEstimate } from '../controllers/monthlyEstimateController';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authenticateToken);

/**
 * GET /api/monthly-estimate
 * 
 * Calcula estimativa mensal de custo baseada nos dias já decorridos do mês.
 * Qualquer usuário autenticado pode ver a estimativa.
 */
router.get('/', requireAdminOrEngineer, getMonthlyEstimate);

export default router;


