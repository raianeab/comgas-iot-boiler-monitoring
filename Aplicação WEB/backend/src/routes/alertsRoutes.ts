import { Router } from 'express';
import { getAlerts, acknowledgeAlert } from '../controllers/alertsController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// Buscar alertas (protegido)
router.get('/', authenticateToken, getAlerts);

// Reconhecer alerta (protegido)
router.patch('/:id/acknowledge', authenticateToken, acknowledgeAlert);

export default router;
