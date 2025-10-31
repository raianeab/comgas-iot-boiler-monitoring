import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';

// Listar todas as regras de alarme
export const getAlertRules = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Usuário não autenticado' });
    }

    // Buscar device_id do usuário
    const userResult = await pool.query(
      'SELECT can_access_device_id FROM user_profiles WHERE id = $1',
      [user.userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    let deviceId = userResult.rows[0].can_access_device_id;

    // Se não tem device específico, usar o primeiro
    if (!deviceId) {
      const deviceResult = await pool.query('SELECT id FROM devices LIMIT 1');
      if (deviceResult.rows.length === 0) {
        return res.status(404).json({ error: 'Nenhum dispositivo encontrado' });
      }
      deviceId = deviceResult.rows[0].id;
    }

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
  } catch (error) {
    console.error('Erro ao buscar regras de alarme:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// Criar nova regra de alarme
export const createAlertRule = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Usuário não autenticado' });
    }

    // Apenas admin e engenheiro podem criar regras
    if (user.role !== 'admin' && user.role !== 'engenheiro') {
      return res.status(403).json({ error: 'Permissão negada' });
    }

    const { name, metric, condition, threshold_value, threshold_min, threshold_max, severity, notification_email } = req.body;

    // Validações
    if (!name || !metric || !condition || !severity) {
      return res.status(400).json({ error: 'Campos obrigatórios faltando' });
    }

    // Buscar device_id
    const userResult = await pool.query(
      'SELECT can_access_device_id FROM user_profiles WHERE id = $1',
      [user.userId]
    );

    let deviceId = userResult.rows[0]?.can_access_device_id;
    if (!deviceId) {
      const deviceResult = await pool.query('SELECT id FROM devices LIMIT 1');
      deviceId = deviceResult.rows[0]?.id;
    }

    // Inserir regra
    const result = await pool.query(
      `INSERT INTO alert_rules 
        (device_id, name, metric, condition, threshold_value, threshold_min, threshold_max, severity, notification_email, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [deviceId, name, metric, condition, threshold_value, threshold_min, threshold_max, severity, notification_email, user.userId]
    );

    console.log('✅ Regra de alarme criada:', result.rows[0]);
    res.status(201).json({ rule: result.rows[0] });
  } catch (error) {
    console.error('Erro ao criar regra de alarme:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// Atualizar regra de alarme
export const updateAlertRule = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Usuário não autenticado' });
    }

    if (user.role !== 'admin' && user.role !== 'engenheiro') {
      return res.status(403).json({ error: 'Permissão negada' });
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
      return res.status(404).json({ error: 'Regra não encontrada' });
    }

    console.log('✅ Regra de alarme atualizada:', result.rows[0]);
    res.status(200).json({ rule: result.rows[0] });
  } catch (error) {
    console.error('Erro ao atualizar regra de alarme:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// Deletar regra de alarme
export const deleteAlertRule = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Usuário não autenticado' });
    }

    if (user.role !== 'admin' && user.role !== 'engenheiro') {
      return res.status(403).json({ error: 'Permissão negada' });
    }

    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM alert_rules WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Regra não encontrada' });
    }

    console.log('✅ Regra de alarme deletada:', result.rows[0]);
    res.status(200).json({ message: 'Regra deletada com sucesso' });
  } catch (error) {
    console.error('Erro ao deletar regra de alarme:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// Ativar/Desativar regra
export const toggleAlertRule = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Usuário não autenticado' });
    }

    if (user.role !== 'admin' && user.role !== 'engenheiro') {
      return res.status(403).json({ error: 'Permissão negada' });
    }

    const { id } = req.params;
    const { is_active } = req.body;

    const result = await pool.query(
      'UPDATE alert_rules SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [is_active, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Regra não encontrada' });
    }

    console.log(`✅ Regra ${is_active ? 'ativada' : 'desativada'}:`, result.rows[0]);
    res.status(200).json({ rule: result.rows[0] });
  } catch (error) {
    console.error('Erro ao alternar regra de alarme:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};
