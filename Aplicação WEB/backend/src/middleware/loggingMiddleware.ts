/**
 * Middleware de Logging para Requisições HTTP
 * 
 * Registra todas as requisições HTTP com informações estruturadas para:
 * - Auditoria e compliance
 * - Debugging e troubleshooting
 * - Análise de performance
 * - Detecção de padrões de uso
 * 
 * Logs incluem: método, path, status code, duração, usuário, IP e user agent.
 */

import { Request, Response, NextFunction } from 'express';
import { logHttp } from '../utils/logger';

/**
 * Middleware que loga todas as requisições HTTP
 * 
 * Captura informações da requisição e resposta, incluindo tempo de execução.
 * O log é feito quando a resposta é enviada (evento 'finish') para garantir
 * que temos o status code final.
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();

  // Capturar quando a resposta é enviada
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const user = (req as any).user;

    logHttp(`${req.method} ${req.path}`, {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userId: user?.userId,
      userRole: user?.role,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
  });

  next();
};
