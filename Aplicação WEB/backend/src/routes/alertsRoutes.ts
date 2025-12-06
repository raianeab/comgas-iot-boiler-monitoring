import { Router } from 'express';
import { getAlerts, acknowledgeAlert } from '../controllers/alertsController';
import { getActiveStatusErrors, getRecentStatusErrors, deleteRecentStatusError } from '../services/mqttService';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// Buscar alertas (protegido)
router.get('/', authenticateToken, getAlerts);

// Erros de sensores (tempo real) vindos do espCentral
router.get('/status-errors', authenticateToken, (req, res) => {
  const data = getActiveStatusErrors();
  res.status(200).json({ errors: data });
});

router.get('/status-errors/history', authenticateToken, (req, res) => {
  const data = getRecentStatusErrors();
  res.status(200).json({ errors: data });
});

router.delete('/status-errors/:id', authenticateToken, (req, res) => {
  const ok = deleteRecentStatusError(req.params.id);
  res.status(ok ? 200 : 404).json({ ok });
});

// Reconhecer alerta (protegido)
router.patch('/:id/acknowledge', authenticateToken, acknowledgeAlert);

export default router;
