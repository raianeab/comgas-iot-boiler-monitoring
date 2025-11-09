import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { getData, getConfig, updateConfig, triggerOTA, getDevices } from '../controllers/deviceController';
import { validateRequest, validateQuery, updateDeviceConfigSchema, getDataQuerySchema } from '../utils/validationSchemas';
import {
  requirePermission,
  requireAdminOrEngineer,
  requireDeviceAccess,
  requireWriteAccess,
} from '../middleware/accessControlMiddleware';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authenticateToken);

// GET /api/devices - Listar dispositivos (todos podem ver)
router.get('/devices', requirePermission('devices:read'), getDevices);

// GET /api/devices/data - Obter dados de telemetria (todos podem ver)
router.get(
  '/devices/data',
  requirePermission('data:read'),
  validateQuery(getDataQuerySchema),
  getData
);

// GET /api/devices/:deviceId/config - Obter configuração (todos podem ver)
router.get(
  '/devices/:deviceId/config',
  requirePermission('devices:read'),
  requireDeviceAccess,
  getConfig
);

// PUT /api/devices/:deviceId/config - Atualizar configuração (apenas operador+)
router.put(
  '/devices/:deviceId/config',
  requireWriteAccess,
  requirePermission('devices:config'),
  requireDeviceAccess,
  validateRequest(updateDeviceConfigSchema),
  updateConfig
);

// POST /api/devices/:deviceId/ota - Iniciar OTA (apenas admin e engenheiro)
router.post(
  '/devices/:deviceId/ota',
  requireAdminOrEngineer,
  requirePermission('devices:ota'),
  requireDeviceAccess,
  triggerOTA
);

// POST /api/export - Exportar dados (apenas admin e engenheiro)
import { exportData } from '../controllers/exportController';
router.post(
  '/export',
  requireAdminOrEngineer,
  requirePermission('data:export'),
  exportData
);

export default router;
