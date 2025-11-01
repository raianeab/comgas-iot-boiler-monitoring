import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { updateDeviceLocationFromCEP, getDeviceWeather, formatWeatherForChatbot } from '../services/weatherService';
import pool from '../config/supabaseClient';

/**
 * Atualizar CEP e localização do dispositivo
 */
export const updateDeviceLocation = async (req: AuthRequest, res: Response) => {
  try {
    const { deviceId } = req.params;
    const { cep } = req.body;

    if (!cep) {
      return res.status(400).json({ error: 'CEP é obrigatório' });
    }

    // Validar formato do CEP
    const cepRegex = /^\d{5}-?\d{3}$/;
    if (!cepRegex.test(cep)) {
      return res.status(400).json({ error: 'CEP inválido. Use formato: 12345-678 ou 12345678' });
    }

    const success = await updateDeviceLocationFromCEP(parseInt(deviceId), cep);

    if (!success) {
      return res.status(400).json({ error: 'Não foi possível atualizar a localização. Verifique o CEP.' });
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
  } catch (error: any) {
    console.error('Erro ao atualizar localização:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

/**
 * Buscar clima atual do dispositivo
 */
export const getDeviceWeatherData = async (req: AuthRequest, res: Response) => {
  try {
    const { deviceId } = req.params;

    const weather = await getDeviceWeather(parseInt(deviceId));

    if (!weather.current) {
      return res.status(404).json({ 
        error: 'Dados de clima não disponíveis. Configure o CEP do dispositivo primeiro.' 
      });
    }

    res.status(200).json({
      current: weather.current,
      forecast: weather.forecast,
      formatted: formatWeatherForChatbot(weather.current, weather.forecast)
    });
  } catch (error: any) {
    console.error('Erro ao buscar clima:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};
