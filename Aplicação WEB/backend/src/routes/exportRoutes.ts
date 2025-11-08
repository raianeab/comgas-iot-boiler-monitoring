import { Router } from 'express';
import { exportData } from '../controllers/exportController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// Rota protegida - apenas admin e engenheiro
router.post('/data', authenticateToken, (req, res, next) => {
  const userRole = (req as any).user?.role;
  
  if (userRole !== 'admin' && userRole !== 'engenheiro') {
    return res.status(403).json({ error: 'Acesso negado. Apenas Admin e Engenheiro podem exportar dados.' });
  }
  
  next();
}, exportData);

export default router;
