/**
 * Rotas de Configuração de Preços
 * 
 * Endpoints para gerenciar preços de gás e energia:
 * - GET /api/price-config: Obter preços atuais
 * - PUT /api/price-config: Atualizar preços (apenas engenheiro/admin)
 */

import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { getPriceConfig, updatePriceConfig } from '../controllers/priceConfigController';
import { requireAdminOrEngineer } from '../middleware/accessControlMiddleware';
import { validateCsrfToken } from '../middleware/csrfMiddleware';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authenticateToken);

/**
 * GET /api/price-config
 * 
 * Obtém configuração de preços atual do dispositivo do usuário.
 * Qualquer usuário autenticado pode ver os preços.
 */
router.get('/', requireAdminOrEngineer, getPriceConfig);

/**
 * PUT /api/price-config
 * 
 * Atualiza configuração de preços.
 * Apenas engenheiros e admins podem atualizar.
 */
router.put('/', requireAdminOrEngineer, validateCsrfToken, updatePriceConfig);

export default router;


