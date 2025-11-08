/**
 * Middleware de Logging para Requisições HTTP
 * Registra todas as requisições com detalhes estruturados
 */

import { Request, Response, NextFunction } from 'express';
import { logHttp } from '../utils/logger';

/**
 * Middleware que loga todas as requisições HTTP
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
