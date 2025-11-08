import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { getData, getConfig, updateConfig, triggerOTA, getDevices } from '../controllers/deviceController';
import { validateRequest, validateQuery, updateDeviceConfigSchema, getDataQuerySchema } from '../utils/validationSchemas';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authenticateToken);

// GET /api/devices - Listar dispositivos
router.get('/devices', getDevices);

// GET /api/devices/data - Obter dados de telemetria
router.get('/devices/data', validateQuery(getDataQuerySchema), getData);

// GET /api/devices/:deviceId/config - Obter configuração do dispositivo
router.get('/devices/:deviceId/config', getConfig);

// PUT /api/devices/:deviceId/config - Atualizar configuração do dispositivo
router.put('/devices/:deviceId/config', validateRequest(updateDeviceConfigSchema), updateConfig);

// POST /api/devices/:deviceId/ota - Iniciar atualização OTA
router.post('/devices/:deviceId/ota', triggerOTA);

// POST /api/export - Exportar dados
import { exportData } from '../controllers/exportController';
router.post('/export', exportData);

export default router;
