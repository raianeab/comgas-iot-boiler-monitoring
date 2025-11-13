/**
 * Controllers de Regras de Alarme
 * 
 * Gerencia CRUD completo de regras de alarme personalizadas. Regras definem
 * condições que, quando violadas, geram alertas automaticamente.
 * 
 * Exemplos de regras:
 * - Temperatura acima de X graus
 * - Consumo abaixo de Y m³/h
 * - Pressão fora do intervalo [min, max]
 * 
 * Apenas admin e engenheiro podem criar/editar/deletar regras.
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError, AuthorizationError, NotFoundError } from '../utils/errors';
import { getUserDeviceIdOrDefault } from '../utils/dbHelpers';

/**
 * Lista todas as regras de alarme de um dispositivo
 * 
 * Retorna regras ordenadas por data de criação (mais recentes primeiro).
 * Inclui informações do criador da regra.
 */
export const getAlertRules = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;
  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  // Buscar device_id usando helper
  const deviceId = await getUserDeviceIdOrDefault(user.userId);

  // Buscar regras
  const result = await pool.query(
    `SELECT 
      ar.*,
      up.email as created_by_email
    FROM alert_rules ar
    LEFT JOIN user_profiles up ON ar.created_by = up.id
    WHERE ar.device_id = $1
    ORDER BY ar.created_at DESC`,
    [deviceId]
  );

  res.status(200).json({ rules: result.rows });
});

/**
 * Cria uma nova regra de alarme
 * 
 * Define uma condição que será monitorada continuamente. Quando a condição
 * for violada, um alerta será gerado automaticamente.
 * 
 * @note Apenas admin e engenheiro podem criar regras
 * @note A regra é associada ao dispositivo do usuário automaticamente
 */
export const createAlertRule = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;
  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  // Apenas admin e engenheiro podem criar regras
  if (user.role !== 'admin' && user.role !== 'engenheiro') {
    throw new AuthorizationError('Apenas administradores e engenheiros podem criar regras');
  }

  // 🔍 DEBUG: Logar dados recebidos
  console.log('📝 Criando regra de alarme:', JSON.stringify(req.body, null, 2));

  const { name, metric, condition, threshold_value, threshold_min, threshold_max, severity, notification_email } = req.body;

  // Buscar device_id usando helper
  const deviceId = await getUserDeviceIdOrDefault(user.userId);

  // Inserir regra
  const result = await pool.query(
    `INSERT INTO alert_rules 
      (device_id, name, metric, condition, threshold_value, threshold_min, threshold_max, severity, notification_email, created_by)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *`,
    [deviceId, name, metric, condition, threshold_value, threshold_min, threshold_max, severity, notification_email, user.userId]
  );

  res.status(201).json({ rule: result.rows[0] });
});

/**
 * Atualiza uma regra de alarme existente
 * 
 * Permite modificar todos os parâmetros de uma regra, incluindo ativação/desativação.
 * 
 * @note Apenas admin e engenheiro podem atualizar regras
 */
export const updateAlertRule = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;
  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  if (user.role !== 'admin' && user.role !== 'engenheiro') {
    throw new AuthorizationError('Apenas administradores e engenheiros podem atualizar regras');
  }

  const { id } = req.params;
  const { name, metric, condition, threshold_value, threshold_min, threshold_max, severity, notification_email, is_active } = req.body;

  const result = await pool.query(
    `UPDATE alert_rules 
    SET name = $1, metric = $2, condition = $3, threshold_value = $4, 
        threshold_min = $5, threshold_max = $6, severity = $7, notification_email = $8, is_active = $9, updated_at = NOW()
    WHERE id = $10
    RETURNING *`,
    [name, metric, condition, threshold_value, threshold_min, threshold_max, severity, notification_email, is_active, id]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Regra de alarme');
  }

  res.status(200).json({ rule: result.rows[0] });
});

/**
 * Deleta uma regra de alarme
 * 
 * Remove permanentemente a regra do sistema. Ação irreversível.
 * 
 * @note Apenas admin e engenheiro podem deletar regras
 */
export const deleteAlertRule = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;
  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  if (user.role !== 'admin' && user.role !== 'engenheiro') {
    throw new AuthorizationError('Apenas administradores e engenheiros podem deletar regras');
  }

  const { id } = req.params;

  const result = await pool.query(
    'DELETE FROM alert_rules WHERE id = $1 RETURNING *',
    [id]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Regra de alarme');
  }

  res.status(200).json({ message: 'Regra deletada com sucesso' });
});

/**
 * Ativa ou desativa uma regra de alarme
 * 
 * Permite pausar temporariamente uma regra sem deletá-la.
 * Regras desativadas não geram alertas, mas mantêm sua configuração.
 * 
 * @note Apenas admin e engenheiro podem alterar status de regras
 */
export const toggleAlertRule = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;
  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  if (user.role !== 'admin' && user.role !== 'engenheiro') {
    throw new AuthorizationError('Apenas administradores e engenheiros podem alterar regras');
  }

  const { id } = req.params;
  const { is_active } = req.body;

  const result = await pool.query(
    'UPDATE alert_rules SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
    [is_active, id]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Regra de alarme');
  }

  res.status(200).json({ rule: result.rows[0] });
});
