import { Router } from 'express';
import { exportData } from '../controllers/exportController';
import { authenticateToken } from '../middleware/authMiddleware';
import { validateRequest, exportDataSchema } from '../utils/validationSchemas';
import { exportLimiter } from '../middleware/rateLimitMiddleware';
import { validateCsrfToken } from '../middleware/csrfMiddleware';

const router = Router();

// Rota protegida - apenas admin e engenheiro
// Rate limiting: 10 exportações por hora
router.post('/data', authenticateToken, exportLimiter, validateCsrfToken, (req, res, next) => {
  const userRole = (req as any).user?.role;
  
  if (userRole !== 'admin' && userRole !== 'engenheiro') {
    return res.status(403).json({ error: 'Acesso negado. Apenas Admin e Engenheiro podem exportar dados.' });
  }
  
  next();
}, validateRequest(exportDataSchema), exportData);

export default router;
