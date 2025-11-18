/**
 * Middleware de Controle de Acesso (RBAC)
 * Implementa o princípio do menor privilégio
 * Previne Broken Access Control (OWASP #1)
 */

import { Response, NextFunction } from 'express';
import { AuthRequest } from './authMiddleware';
import { AuthorizationError } from '../utils/errors';
import { logWarn } from '../utils/logger';
import { normalizeRole } from '../utils/roleNormalizer';

/**
 * Tipos de papéis (roles) do sistema
 */
export enum UserRole {
  ADMIN = 'admin',
  ENGENHEIRO = 'engenheiro',
  OPERADOR = 'operador',
  VISUALIZADOR = 'visualizador',
}

/**
 * Permissões por papel
 */
const rolePermissions: Record<UserRole, string[]> = {
  [UserRole.ADMIN]: [
    'users:read',
    'users:write',
    'users:delete',
    'devices:read',
    'devices:write',
    'devices:delete',
    'devices:config',
    'devices:ota',
    'alerts:read',
    'alerts:write',
    'alerts:delete',
    'data:read',
    'data:export',
    'chatbot:use',
  ],
  [UserRole.ENGENHEIRO]: [
    'devices:read',
    'devices:write',
    'devices:config',
    'devices:ota',
    'alerts:read',
    'alerts:write',
    'alerts:delete', // ✅ Engenheiro pode deletar alertas
    'data:read',
    'data:export',
    'chatbot:use',
  ],
  [UserRole.OPERADOR]: [
    'devices:read',
    'devices:write',
    'alerts:read',
    'alerts:write',
    'alerts:delete',
    'data:read',
    'chatbot:use',
  ],
  [UserRole.VISUALIZADOR]: [
    'devices:read',
    'alerts:read',
    'alerts:write',
    'alerts:delete',
    'data:read',
    'chatbot:use',
  ],
};

/**
 * Verifica se um papel tem uma permissão específica
 */
export const hasPermission = (role: string, permission: string): boolean => {
  // Normalizar role para garantir compatibilidade
  const normalizedRole = normalizeRole(role) as UserRole;
  const permissions = rolePermissions[normalizedRole] || [];
  return permissions.includes(permission);
};

/**
 * Middleware que requer um ou mais papéis específicos
 * @param allowedRoles - Array de papéis permitidos
 */
export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.user;

    if (!user) {
      logWarn('Tentativa de acesso sem autenticação', {
        path: req.path,
        method: req.method,
        ip: req.ip,
      });
      throw new AuthorizationError('Autenticação necessária');
    }

    // Normalizar role para garantir compatibilidade
    const normalizedRole = normalizeRole(user.role) as UserRole;
    const userRole = normalizedRole;

    if (!allowedRoles.includes(userRole)) {
      logWarn('Tentativa de acesso negado por papel', {
        userId: user.userId,
        userRole: user.role,
        normalizedRole: normalizedRole,
        requiredRoles: allowedRoles,
        path: req.path,
        method: req.method,
        ip: req.ip,
      });
      throw new AuthorizationError(
        `Acesso negado. Papéis permitidos: ${allowedRoles.join(', ')}`
      );
    }

    next();
  };
};

/**
 * Middleware que requer uma permissão específica
 * @param permission - Permissão necessária (ex: 'devices:write')
 */
export const requirePermission = (permission: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.user;

    if (!user) {
      logWarn('Tentativa de acesso sem autenticação', {
        path: req.path,
        method: req.method,
        ip: req.ip,
      });
      throw new AuthorizationError('Autenticação necessária');
    }

    // Normalizar role antes de verificar permissão
    const normalizedRole = normalizeRole(user.role);

    if (!hasPermission(normalizedRole, permission)) {
      logWarn('Tentativa de acesso negado por permissão', {
        userId: user.userId,
        userRole: user.role,
        normalizedRole: normalizedRole,
        requiredPermission: permission,
        path: req.path,
        method: req.method,
        ip: req.ip,
      });
      throw new AuthorizationError(
        `Permissão negada. Necessária: ${permission}`
      );
    }

    next();
  };
};

/**
 * Middleware que verifica se o usuário pode acessar um recurso específico
 * Previne escalonamento horizontal (acessar dados de outros usuários)
 */
export const requireResourceOwnership = (resourceIdParam: string = 'id') => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.user;

    if (!user) {
      throw new AuthorizationError('Autenticação necessária');
    }

    // Admin pode acessar qualquer recurso
    if (user.role === UserRole.ADMIN) {
      return next();
    }

    const resourceId = req.params[resourceIdParam] || req.body[resourceIdParam];
    const userId = user.userId;

    // Verificar se o recurso pertence ao usuário
    // Esta verificação deve ser customizada por recurso
    if (resourceId && resourceId !== userId.toString()) {
      logWarn('Tentativa de acesso a recurso de outro usuário', {
        userId: user.userId,
        userRole: user.role,
        resourceId,
        path: req.path,
        method: req.method,
        ip: req.ip,
      });
      throw new AuthorizationError('Você não tem permissão para acessar este recurso');
    }

    next();
  };
};

/**
 * Middleware que verifica se o usuário pode acessar um dispositivo específico
 * Previne acesso a dispositivos não autorizados
 */
export const requireDeviceAccess = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const user = req.user;

  if (!user) {
    throw new AuthorizationError('Autenticação necessária');
  }

  // Admin pode acessar qualquer dispositivo
  if (user.role === UserRole.ADMIN) {
    return next();
  }

  const deviceId = req.params.deviceId || req.body.deviceId || req.query.deviceId;

  // Se não há deviceId na requisição, permitir (será tratado pelo controller)
  if (!deviceId) {
    return next();
  }

  // Verificar se o usuário tem acesso ao dispositivo
  const { canUserAccessDevice } = require('../utils/dbHelpers');
  const hasAccess = await canUserAccessDevice(user.userId, Number(deviceId), user.role);

  if (!hasAccess) {
    logWarn('Tentativa de acesso a dispositivo não autorizado', {
      userId: user.userId,
      userRole: user.role,
      deviceId,
      path: req.path,
      method: req.method,
      ip: req.ip,
    });
    throw new AuthorizationError('Você não tem permissão para acessar este dispositivo');
  }

  next();
};

/**
 * Middleware que bloqueia acesso a rotas administrativas
 * Previne escalonamento vertical (acessar funções administrativas)
 */
export const requireAdmin = requireRole(UserRole.ADMIN);

/**
 * Middleware que permite apenas admin e engenheiro
 */
export const requireAdminOrEngineer = requireRole(UserRole.ADMIN, UserRole.ENGENHEIRO);

/**
 * Middleware que permite todos exceto visualizador
 */
export const requireWriteAccess = requireRole(
  UserRole.ADMIN,
  UserRole.ENGENHEIRO,
  UserRole.OPERADOR
);
