/**
 * Rotas de Análise de Custos
 * 
 * Endpoints para análise financeira detalhada:
 * - GET /api/cost-analysis/historical: Dados históricos (últimos 6 meses)
 * - GET /api/cost-analysis/breakdown: Breakdown por período e dia da semana
 * - GET /api/cost-analysis/efficiency: Métricas de eficiência
 */

import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { requireAdminOrEngineer } from '../middleware/accessControlMiddleware';
import { getHistoricalCosts, getCostBreakdown, getEfficiencyMetrics } from '../controllers/costAnalysisController';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authenticateToken);

/**
 * GET /api/cost-analysis/historical
 * 
 * Obtém dados históricos de custos dos últimos 6 meses.
 */
router.get('/historical', requireAdminOrEngineer, getHistoricalCosts);

/**
 * GET /api/cost-analysis/breakdown
 * 
 * Obtém breakdown de custos por período do dia e dia da semana.
 * Query params: period (número de dias, padrão: 30)
 */
router.get('/breakdown', requireAdminOrEngineer, getCostBreakdown);

/**
 * GET /api/cost-analysis/efficiency
 * 
 * Obtém métricas de eficiência e economia potencial.
 */
router.get('/efficiency', requireAdminOrEngineer, getEfficiencyMetrics);

export default router;



