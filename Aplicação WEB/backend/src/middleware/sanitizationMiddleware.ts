/**
 * Middleware de Sanitização Automática
 * Sanitiza todos os inputs antes de chegarem aos controllers
 */

import { Request, Response, NextFunction } from 'express';
import { sanitizeObject } from '../utils/sanitization';

/**
 * Middleware que sanitiza automaticamente body, query e params
 */
export const sanitizeInputs = (req: Request, res: Response, next: NextFunction) => {
  // Sanitizar body
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  
  // Sanitizar query params
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  
  // Sanitizar route params
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  
  next();
};
