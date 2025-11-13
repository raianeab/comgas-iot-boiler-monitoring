import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import {
  getAlertRules,
  createAlertRule,
  updateAlertRule,
  deleteAlertRule,
  toggleAlertRule
} from '../controllers/alertRulesController';
import {
  validateRequest,
  createAlertRuleSchema,
  updateAlertRuleSchema,
  toggleAlertRuleSchema
} from '../utils/validationSchemas';
import { createResourceLimiter } from '../middleware/rateLimitMiddleware';
import { requireRole, UserRole, requirePermission } from '../middleware/accessControlMiddleware';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authenticateToken);

// GET /api/alert-rules - Listar todas as regras (todos podem ver)
router.get('/', requirePermission('alerts:read'), getAlertRules);

// POST /api/alert-rules - Criar nova regra (apenas admin e engenheiro)
router.post(
  '/',
  requireRole(UserRole.ADMIN, UserRole.ENGENHEIRO, UserRole.OPERADOR),
  requirePermission('alerts:write'),
  createResourceLimiter,
  validateRequest(createAlertRuleSchema),
  createAlertRule
);

// PUT /api/alert-rules/:id - Atualizar regra (apenas admin e engenheiro)
router.put(
  '/:id',
  requireRole(UserRole.ADMIN, UserRole.ENGENHEIRO, UserRole.OPERADOR),
  requirePermission('alerts:write'),
  validateRequest(updateAlertRuleSchema),
  updateAlertRule
);

// DELETE /api/alert-rules/:id - Deletar regra (apenas admin e engenheiro)
router.delete(
  '/:id',
  requireRole(UserRole.ADMIN, UserRole.ENGENHEIRO, UserRole.OPERADOR),
  requirePermission('alerts:delete'),
  deleteAlertRule
);

// PATCH /api/alert-rules/:id/toggle - Ativar/Desativar regra (apenas admin e engenheiro)
router.patch(
  '/:id/toggle',
  requireRole(UserRole.ADMIN, UserRole.ENGENHEIRO, UserRole.OPERADOR),
  requirePermission('alerts:write'),
  validateRequest(toggleAlertRuleSchema),
  toggleAlertRule
);

export default router;
