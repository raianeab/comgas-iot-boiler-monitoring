import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import {
  getAlertRules,
  createAlertRule,
  updateAlertRule,
  deleteAlertRule,
  toggleAlertRule
} from '../controllers/alertRulesController';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authenticateToken);

// GET /api/alert-rules - Listar todas as regras
router.get('/', getAlertRules);

// POST /api/alert-rules - Criar nova regra
router.post('/', createAlertRule);

// PUT /api/alert-rules/:id - Atualizar regra
router.put('/:id', updateAlertRule);

// DELETE /api/alert-rules/:id - Deletar regra
router.delete('/:id', deleteAlertRule);

// PATCH /api/alert-rules/:id/toggle - Ativar/Desativar regra
router.patch('/:id/toggle', toggleAlertRule);

export default router;
