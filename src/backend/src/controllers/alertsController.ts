/**
 * Controllers de Alertas
 * 
 * Gerencia operações relacionadas a alertas do sistema, incluindo:
 * - Consulta de alertas recentes
 * - Reconhecimento (acknowledgment) de alertas
 * 
 * Alertas são gerados automaticamente quando regras de alarme são violadas.
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError } from '../utils/errors';
import { getUserDeviceIdOrDefault } from '../utils/dbHelpers';

/**
 * Obtém alertas recentes de um dispositivo
 * 
 * Retorna alertas ordenados por data (mais recentes primeiro).
 * Usuários só veem alertas de seus próprios dispositivos.
 * 
 * @param limit - Número máximo de alertas a retornar (padrão: 10)
 */
export const getAlerts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const client = await pool.connect();
  
  try {
    const user = req.user;
    if (!user) {
      throw new AuthenticationError('Usuário não autenticado');
    }

    const limit = Number.parseInt(req.query.limit as string) || 10;
    
    // Buscar device_id usando helper
    const finalDeviceId = await getUserDeviceIdOrDefault(user.userId);

    // Buscar alertas recentes
    const result = await client.query(
      `SELECT id, type, severity, message, value, threshold, timestamp, acknowledged, created_at
       FROM alerts
       WHERE device_id = $1
       ORDER BY timestamp DESC
       LIMIT $2`,
      [finalDeviceId, limit]
    );

    res.status(200).json({
      alerts: result.rows,
      total: result.rows.length
    });
  } finally {
    client.release();
  }
});

/**
 * Reconhece um alerta
 * 
 * Marca um alerta como reconhecido (acknowledged). Isso permite que
 * operadores indiquem que estão cientes do problema e estão tomando ação.
 * 
 * @param id - ID do alerta a ser reconhecido
 */
export const acknowledgeAlert = asyncHandler(async (req: AuthRequest, res: Response) => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;
    
    await client.query(
      'UPDATE alerts SET acknowledged = TRUE WHERE id = $1',
      [id]
    );

    res.status(200).json({ message: 'Alerta reconhecido com sucesso' });
  } finally {
    client.release();
  }
});
