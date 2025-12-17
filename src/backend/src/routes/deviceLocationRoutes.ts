import express from 'express';
import { updateDeviceLocation, getDeviceWeatherData } from '../controllers/deviceLocationController';
import { authenticateToken } from '../middleware/authMiddleware';
import { validateRequest, updateDeviceLocationSchema } from '../utils/validationSchemas';

const router = express.Router();

// Atualizar CEP/localização do dispositivo
router.put('/devices/:deviceId/location', authenticateToken, validateRequest(updateDeviceLocationSchema), updateDeviceLocation);

// Buscar clima do dispositivo
router.get('/devices/:deviceId/weather', authenticateToken, getDeviceWeatherData);

export default router;
