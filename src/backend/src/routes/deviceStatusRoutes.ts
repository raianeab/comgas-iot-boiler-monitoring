import { Router } from 'express';
import { getDeviceStatus, getAllDevicesStatus } from '../controllers/deviceStatusController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// Buscar status de todos os dispositivos
router.get('/', authenticateToken, getAllDevicesStatus);

// Buscar status de um dispositivo específico
router.get('/:device_uuid', authenticateToken, getDeviceStatus);

export default router;
