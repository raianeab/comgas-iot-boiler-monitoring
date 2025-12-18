/**
 * Rotas da API Principal
 * 
 * Define endpoints para operações com dispositivos IoT:
 * - Listagem e consulta de dispositivos
 * - Consulta de dados de telemetria
 * - Gerenciamento de configurações
 * - Operações OTA (Over-The-Air updates)
 * - Exportação de dados
 * 
 * Todas as rotas requerem autenticação e implementam controle
 * de acesso baseado em roles e permissões específicas.
 */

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

/**
 * Middleware de autenticação aplicado a todas as rotas
 * 
 * Todas as rotas desta API requerem token JWT válido.
 * O middleware authenticateToken valida o token e anexa
 * informações do usuário ao req.user.
 */
router.use(authenticateToken);

/**
 * GET /api/devices
 * 
 * Lista todos os dispositivos disponíveis para o usuário.
 * Usuários não-admin só veem seus próprios dispositivos.
 */
router.get('/devices', requirePermission('devices:read'), getDevices);

/**
 * GET /api/devices/data
 * 
 * Obtém dados de telemetria com filtros opcionais (data, deviceId, limit).
 * Validação de query params previne SQL injection e DoS.
 */
router.get(
  '/devices/data',
  requirePermission('data:read'),
  validateQuery(getDataQuerySchema),
  getData
);

/**
 * GET /api/devices/:deviceId/config
 * 
 * Obtém configuração de um dispositivo específico.
 * Verifica se usuário tem acesso ao dispositivo.
 */
router.get(
  '/devices/:deviceId/config',
  requirePermission('devices:read'),
  requireDeviceAccess,
  getConfig
);

/**
 * PUT /api/devices/:deviceId/config
 * 
 * Atualiza configuração de um dispositivo.
 * Apenas operador+ pode atualizar. Configuração é enviada via MQTT após salvar.
 */
router.put(
  '/devices/:deviceId/config',
  requireWriteAccess,
  requirePermission('devices:config'),
  requireDeviceAccess,
  validateRequest(updateDeviceConfigSchema),
  updateConfig
);

/**
 * POST /api/devices/:deviceId/ota
 * 
 * Inicia processo de atualização OTA (Over-The-Air) do firmware.
 * Apenas admin e engenheiro podem executar OTA por segurança.
 */
router.post(
  '/devices/:deviceId/ota',
  requireAdminOrEngineer,
  requirePermission('devices:ota'),
  requireDeviceAccess,
  triggerOTA
);

/**
 * POST /api/export
 * 
 * Exporta dados de telemetria em formato CSV ou XLSX.
 * Operação pesada, apenas admin e engenheiro podem exportar.
 */
import { exportData } from '../controllers/exportController';
router.post(
  '/export',
  requireAdminOrEngineer,
  requirePermission('data:export'),
  exportData
);

export default router;
