/**
 * Middleware de Sanitização Automática
 * 
 * Sanitiza todos os inputs (body, query, params) antes de chegarem aos controllers.
 * Remove caracteres perigosos e normaliza dados para prevenir:
 * - XSS (Cross-Site Scripting)
 * - Injection attacks
 * - Data corruption
 * 
 * 🔒 SEGURANÇA: Primeira linha de defesa contra input malicioso
 * 
 * Algumas rotas são excluídas da sanitização automática quando precisam
 * processar dados complexos que seriam corrompidos pela sanitização genérica.
 */

import { Request, Response, NextFunction } from 'express';
import { sanitizeObject } from '../utils/sanitization';

/**
 * Rotas que devem pular a sanitização automática
 * 
 * Essas rotas têm validação e sanitização customizada mais específica:
 * - /api/alert-rules: Validação complexa de regras
 * - /api/chatbot: Processamento de linguagem natural
 */
const SKIP_SANITIZATION_PATHS = [
  '/api/alert-rules',
  '/api/chatbot',
];

/**
 * Middleware que sanitiza automaticamente todos os inputs
 * 
 * Sanitiza body, query params e route params.
 * 
 * IMPORTANTE: No Express 5+, req.query e req.params são read-only.
 * Usamos Object.defineProperty para substituí-los com versões sanitizadas.
 * 
 * @note Se sanitização falhar, loga erro mas continua (fail-safe)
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
