/**
 * Rotas de Debug
 * Apenas para desenvolvimento/troubleshooting
 */

import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { getLatestReadings, checkTableStructure } from '../controllers/debugController';
import { requireAdmin } from '../middleware/accessControlMiddleware';

const router = Router();

// Todas as rotas requerem autenticação e admin
router.use(authenticateToken);
router.use(requireAdmin);

// GET /debug/latest-readings - Últimas leituras
router.get('/latest-readings', getLatestReadings);

// GET /debug/table-structure - Estrutura da tabela
router.get('/table-structure', checkTableStructure);

export default router;
