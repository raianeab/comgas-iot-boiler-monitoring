/**
 * Middleware de Autorização (RBAC - Role-Based Access Control)
 * Implementa controle de acesso baseado em papéis para prevenir Broken Access Control (OWASP Top 10 #1)
 * 
 * Princípios aplicados:
 * - Princípio do menor privilégio: usuários só têm acesso ao necessário
 * - Validação no servidor: nunca confiar no cliente
 * - Separação de responsabilidades: middleware reutilizável
 */

import { Response, NextFunction } from 'express';
import { AuthRequest } from './authMiddleware';
import { AuthorizationError } from '../utils/errors';

/**
 * Roles disponíveis no sistema
 * Ordem de privilégios (maior para menor):
 * - admin: Acesso total ao sistema
 * - engenheiro: Pode criar/editar regras, exportar dados, realizar OTA
 * - operador: Pode visualizar dados e reconhecer alertas
 * - visualizador: Apenas leitura
 */
export type UserRole = 'admin' | 'engenheiro' | 'operador' | 'visualizador';

/**
 * Middleware para exigir uma role específica
 * Retorna erro 403 se o usuário não tiver a role necessária
 * 
 * @param requiredRole - Role necessária para acessar a rota
 * 
 * @example
 * router.put('/config/:deviceId', 
 *   authenticateToken, 
 *   requireRole('admin'), 
 *   updateConfig
 * );
 */
export function requireRole(requiredRole: UserRole) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AuthorizationError('Usuário não autenticado');
    }

    const userRole = req.user.role as UserRole;

    // Admin tem acesso a tudo
    if (userRole === 'admin') {
      return next();
    }

    // Verificar se o usuário tem a role necessária
    if (userRole !== requiredRole) {
      throw new AuthorizationError(
        `Acesso negado. Role necessária: ${requiredRole}. Sua role: ${userRole}`
      );
    }

    next();
  };
}

/**
 * Middleware para exigir uma das roles especificadas
 * Retorna erro 403 se o usuário não tiver nenhuma das roles necessárias
 * 
 * @param allowedRoles - Array de roles permitidas
 * 
 * @example
 * router.post('/alert-rules', 
 *   authenticateToken, 
 *   requireAnyRole(['admin', 'engenheiro']), 
 *   createAlertRule
 * );
 */
export function requireAnyRole(allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AuthorizationError('Usuário não autenticado');
    }

    const userRole = req.user.role as UserRole;

    // Admin tem acesso a tudo
    if (userRole === 'admin') {
      return next();
    }

    // Verificar se o usuário tem uma das roles permitidas
    if (!allowedRoles.includes(userRole)) {
      throw new AuthorizationError(
        `Acesso negado. Roles permitidas: ${allowedRoles.join(', ')}. Sua role: ${userRole}`
      );
    }

    next();
  };
}

/**
 * Middleware para verificar se o usuário tem permissão de escrita
 * Visualizadores não podem criar, atualizar ou deletar recursos
 * 
 * @example
 * router.patch('/alerts/:id/acknowledge', 
 *   authenticateToken, 
 *   requireWritePermission, 
 *   acknowledgeAlert
 * );
 */
export function requireWritePermission(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    throw new AuthorizationError('Usuário não autenticado');
  }

  const userRole = req.user.role as UserRole;

  // Visualizadores não podem modificar recursos
  if (userRole === 'visualizador') {
    throw new AuthorizationError('Visualizadores não têm permissão para modificar recursos');
  }

  next();
}

