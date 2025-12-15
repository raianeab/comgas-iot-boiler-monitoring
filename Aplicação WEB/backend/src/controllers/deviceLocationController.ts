import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { updateDeviceLocationFromCEP, getDeviceWeather, formatWeatherForChatbot } from '../services/weatherService';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { ValidationError, NotFoundError } from '../utils/errors';

/**
 * Atualizar CEP e localização do dispositivo
 */
export const updateDeviceLocation = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { deviceId } = req.params;
  const { cep } = req.body;

  const success = await updateDeviceLocationFromCEP(Number.parseInt(deviceId), cep);

  if (!success) {
    throw new ValidationError('Não foi possível atualizar a localização. Verifique o CEP.');
  }

  // Buscar dados atualizados
  const result = await pool.query(
    'SELECT id, name, cep, city, state, latitude, longitude FROM devices WHERE id = $1',
    [deviceId]
  );

  res.status(200).json({
    message: 'Localização atualizada com sucesso',
    device: result.rows[0]
  });
});

/**
 * Buscar clima atual do dispositivo
 */
export const getDeviceWeatherData = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { deviceId } = req.params;

  const weather = await getDeviceWeather(Number.parseInt(deviceId));

  if (!weather.current) {
    throw new NotFoundError('Dados de clima. Configure o CEP do dispositivo primeiro');
  }

  res.status(200).json({
    current: weather.current,
    forecast: weather.forecast,
    formatted: formatWeatherForChatbot(weather.current, weather.forecast)
  });
});
