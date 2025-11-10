/**
 * Middleware de Sanitização Automática
 * Sanitiza todos os inputs antes de chegarem aos controllers
 * 
 * 🔒 SEGURANÇA: Sanitiza XSS em todos os inputs
 */

import { Request, Response, NextFunction } from 'express';
import { sanitizeObject } from '../utils/sanitization';

/**
 * Rotas que devem pular a sanitização (para evitar quebrar validações complexas)
 */
const SKIP_SANITIZATION_PATHS = [
  '/api/alert-rules',
  '/api/chatbot',
];

/**
 * Middleware que sanitiza automaticamente body, query e params
 * 
 * Nota: req.query e req.params são read-only no Express 5+
 * Precisamos usar Object.defineProperty para modificá-los
 */
export const sanitizeInputs = (req: Request, res: Response, next: NextFunction) => {
  try {
    // Pular sanitização para rotas específicas
    if (SKIP_SANITIZATION_PATHS.some(path => req.path.startsWith(path))) {
      return next();
    }
    
    // Sanitizar body (writable)
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeObject(req.body);
    }
    
    // Sanitizar query params (read-only, precisa de defineProperty)
    if (req.query && typeof req.query === 'object') {
      const sanitizedQuery = sanitizeObject(req.query);
      Object.defineProperty(req, 'query', {
        value: sanitizedQuery,
        writable: true,
        enumerable: true,
        configurable: true
      });
    }
    
    // Sanitizar route params (read-only, precisa de defineProperty)
    if (req.params && typeof req.params === 'object') {
      const sanitizedParams = sanitizeObject(req.params);
      Object.defineProperty(req, 'params', {
        value: sanitizedParams,
        writable: true,
        enumerable: true,
        configurable: true
      });
    }
    
    next();
  } catch (error) {
    // Se houver erro na sanitização, logar e continuar
    console.error('Erro ao sanitizar inputs:', error);
    next();
  }
};
