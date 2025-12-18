/**
 * Utilitários para operações comuns de banco de dados
 * Implementa DRY (Don't Repeat Yourself) para queries repetitivas
 */

import pool from '../config/supabaseClient';
import { NotFoundError } from './errors';

/**
 * Busca o device_id associado a um usuário
 * 
 * @param userId - ID do usuário
 * @returns device_id do usuário ou null se não encontrado
 * 
 * @example
 * const deviceId = await getUserDeviceId('user-123');
 * if (!deviceId) {
 *   throw new NotFoundError('Dispositivo não encontrado para este usuário');
 * }
 */
export async function getUserDeviceId(userId: string): Promise<number | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT can_access_device_id FROM user_profiles WHERE id = $1',
      [userId]
    );
    return result.rows[0]?.can_access_device_id || null;
  } finally {
    client.release();
  }
}

/**
 * Busca o device_id do usuário ou retorna o primeiro dispositivo disponível
 * Útil para garantir que sempre há um dispositivo para consultas
 * 
 * @param userId - ID do usuário
 * @returns device_id do usuário ou primeiro dispositivo disponível
 * @throws {NotFoundError} Se nenhum dispositivo for encontrado
 * 
 * @example
 * const deviceId = await getUserDeviceIdOrDefault('user-123');
 * // Sempre retorna um deviceId válido ou lança erro
 */
export async function getUserDeviceIdOrDefault(userId: string): Promise<number> {
  const client = await pool.connect();
  try {
    // Tentar buscar device do usuário
    const userResult = await client.query(
      'SELECT can_access_device_id FROM user_profiles WHERE id = $1',
      [userId]
    );
    
    const userDeviceId = userResult.rows[0]?.can_access_device_id;
    if (userDeviceId) {
      return userDeviceId;
    }

    // Fallback: buscar primeiro dispositivo disponível
    const deviceResult = await client.query('SELECT id FROM devices LIMIT 1');
    const defaultDeviceId = deviceResult.rows[0]?.id;
    
    if (!defaultDeviceId) {
      throw new NotFoundError('Nenhum dispositivo encontrado no sistema');
    }

    return defaultDeviceId;
  } finally {
    client.release();
  }
}

/**
 * Verifica se um usuário tem permissão para acessar um dispositivo específico
 * 
 * @param userId - ID do usuário
 * @param deviceId - ID do dispositivo
 * @param userRole - Role do usuário (admin tem acesso a tudo)
 * @returns true se o usuário pode acessar o dispositivo
 * 
 * @example
 * const canAccess = await canUserAccessDevice('user-123', 1, 'operador');
 * if (!canAccess) {
 *   throw new AuthorizationError('Acesso negado a este dispositivo');
 * }
 */
export async function canUserAccessDevice(
  userId: string,
  deviceId: number,
  userRole: string
): Promise<boolean> {
  // Admin e Engenheiro têm acesso a todos os dispositivos
  if (userRole === 'admin' || userRole === 'engenheiro') {
    return true;
  }

  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT can_access_device_id FROM user_profiles WHERE id = $1',
      [userId]
    );
    
    const userDeviceId = result.rows[0]?.can_access_device_id;
    
    // Se não tem device associado, não pode acessar
    if (!userDeviceId) {
      return false;
    }

    // Verificar se o device solicitado é o mesmo do usuário
    return userDeviceId === deviceId;
  } finally {
    client.release();
  }
}

/**
 * Busca informações básicas de um usuário
 * 
 * @param userId - ID do usuário
 * @returns Objeto com dados do usuário
 * @throws {NotFoundError} Se usuário não for encontrado
 * 
 * @example
 * const user = await getUserInfo('user-123');
 * console.log(user.email, user.role);
 */
export async function getUserInfo(userId: string) {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT id, email, full_name, role, can_access_device_id FROM user_profiles WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Usuário não encontrado');
    }

    return result.rows[0];
  } finally {
    client.release();
  }
}

/**
 * Executa uma query com tratamento automático de conexão
 * Wrapper para simplificar queries simples
 * 
 * @param query - SQL query
 * @param params - Parâmetros da query
 * @returns Resultado da query
 * 
 * @example
 * const result = await executeQuery(
 *   'SELECT * FROM devices WHERE id = $1',
 *   [deviceId]
 * );
 */
export async function executeQuery<T = any>(
  query: string,
  params: any[] = []
): Promise<T[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(query, params);
    return result.rows;
  } finally {
    client.release();
  }
}

/**
 * Busca um único registro ou lança erro se não encontrado
 * 
 * @param query - SQL query
 * @param params - Parâmetros da query
 * @param errorMessage - Mensagem de erro customizada
 * @returns Primeiro registro encontrado
 * @throws {NotFoundError} Se nenhum registro for encontrado
 * 
 * @example
 * const device = await findOneOrFail(
 *   'SELECT * FROM devices WHERE id = $1',
 *   [deviceId],
 *   'Dispositivo não encontrado'
 * );
 */
export async function findOneOrFail<T = any>(
  query: string,
  params: any[] = [],
  errorMessage: string = 'Registro não encontrado'
): Promise<T> {
  const results = await executeQuery<T>(query, params);
  
  if (results.length === 0) {
    throw new NotFoundError(errorMessage);
  }

  return results[0];
}
