/**
 * Controller de Configurações de Preço
 * 
 * Gerencia configuração de preço do gás para cálculos de custo.
 * O custo é calculado apenas pelo consumo de gás (m³), pois a energia (kWh)
 * é apenas uma métrica derivada que mostra quanta energia térmica foi gerada.
 * O que realmente importa para o custo mensal é o consumo de gás.
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError, AuthorizationError } from '../utils/errors';
import { getUserDeviceIdOrDefault } from '../utils/dbHelpers';
import { normalizeRole } from '../utils/roleNormalizer';

/**
 * Obtém configuração de preços atual
 * 
 * Retorna os preços configurados para o dispositivo do usuário.
 * Se não houver configuração, retorna valores padrão.
 */
export const getPriceConfig = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;
  
  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  const deviceId = await getUserDeviceIdOrDefault(user.userId);

  // Buscar configuração de preço do gás
  const result = await pool.query(
    `SELECT gas_price_per_m3, updated_at
     FROM price_config
     WHERE device_id = $1`,
    [deviceId]
  );

  // Se não houver configuração, retornar valor padrão
  if (result.rows.length === 0) {
    return res.status(200).json({
      gasPricePerM3: 5.0,
      updatedAt: null,
    });
  }

  const config = result.rows[0];
  res.status(200).json({
    gasPricePerM3: parseFloat(config.gas_price_per_m3) || 5.0,
    updatedAt: config.updated_at,
  });
});

/**
 * Atualiza configuração de preços
 * 
 * Apenas engenheiros e admins podem atualizar preços.
 * Valida valores para garantir que são positivos.
 */
export const updatePriceConfig = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;
  
  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  // Apenas engenheiros e admins podem atualizar (normalizar role)
  const userRole = normalizeRole(user.role);
  if (userRole !== 'engenheiro' && userRole !== 'admin') {
    throw new AuthorizationError('Apenas engenheiros podem atualizar configurações de preço');
  }

  const { gasPricePerM3 } = req.body;

  // Validação
  if (gasPricePerM3 === undefined || typeof gasPricePerM3 !== 'number' || gasPricePerM3 < 0) {
    return res.status(400).json({ error: 'Preço do gás deve ser um número positivo' });
  }

  const deviceId = await getUserDeviceIdOrDefault(user.userId);

  // Verificar se já existe configuração
  const existingResult = await pool.query(
    'SELECT id FROM price_config WHERE device_id = $1',
    [deviceId]
  );

  if (existingResult.rows.length > 0) {
    // Atualizar configuração existente
    await pool.query(
      `UPDATE price_config 
       SET gas_price_per_m3 = $1, updated_at = NOW()
       WHERE device_id = $2`,
      [gasPricePerM3, deviceId]
    );
  } else {
    // Criar nova configuração
    await pool.query(
      `INSERT INTO price_config (device_id, gas_price_per_m3)
       VALUES ($1, $2)
       ON CONFLICT (device_id) DO UPDATE SET
         gas_price_per_m3 = EXCLUDED.gas_price_per_m3,
         updated_at = NOW()`,
      [deviceId, gasPricePerM3]
    );
  }

  // Retornar configuração atualizada
  const result = await pool.query(
    `SELECT gas_price_per_m3, updated_at
     FROM price_config
     WHERE device_id = $1`,
    [deviceId]
  );

  const config = result.rows[0];
  res.status(200).json({
    gasPricePerM3: parseFloat(config.gas_price_per_m3),
    updatedAt: config.updated_at,
    message: 'Configuração de preço do gás atualizada com sucesso',
  });
});

