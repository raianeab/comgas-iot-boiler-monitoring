/**
 * Middleware de Proteção CSRF
 * Implementa Double Submit Cookie Pattern para APIs stateless
 * 
 * 🔒 SEGURANÇA: Previne Cross-Site Request Forgery (CSRF)
 */

import { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { AuthenticationError } from '../utils/errors';
import { logWarn, logInfo } from '../utils/logger';

/**
 * Gera um token CSRF aleatório criptograficamente seguro
 * 
 * @returns Token CSRF de 64 caracteres hexadecimais
 */
export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Middleware para gerar e enviar token CSRF
 * Usado em rotas de login/autenticação
 * 
 * O token é enviado de duas formas:
 * 1. Cookie httpOnly (não acessível via JavaScript)
 * 2. Response body (para o cliente armazenar)
 */
export function setCsrfToken(req: Request, res: Response, next: NextFunction): void {
  try {
    // Gerar token CSRF
    const csrfToken = generateCsrfToken();
    
    // Enviar em cookie httpOnly
    res.cookie('csrf_token', csrfToken, {
      httpOnly: true, // Não acessível via JavaScript
      secure: process.env.NODE_ENV === 'production', // Apenas HTTPS em produção
      sameSite: 'strict', // Previne envio em requisições cross-site
      maxAge: 24 * 60 * 60 * 1000, // 24 horas
      path: '/',
    });
    
    // Disponibilizar token para resposta (cliente armazena em memória/localStorage)
    (req as any).csrfToken = csrfToken;
    
    logInfo('Token CSRF gerado', {
      path: req.path,
      method: req.method,
    });
    
    next();
  } catch (error) {
    logWarn('Erro ao gerar token CSRF', { error });
    next(error);
  }
}

/**
 * Middleware para validar token CSRF
 * Usado em rotas state-changing (POST, PUT, DELETE, PATCH)
 * 
 * Implementa Double Submit Cookie Pattern:
 * 1. Token no cookie (httpOnly)
 * 2. Token no header X-CSRF-Token
 * 3. Compara ambos usando timing-safe comparison
 */
export function validateCsrfToken(req: Request, res: Response, next: NextFunction): void {
  try {
    const env = (process.env.NODE_ENV || '').toLowerCase();
    if (env !== 'production') {
      return next();
    }
    // Ignorar métodos seguros (não modificam estado)
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      return next();
    }
    
    // Obter token do cookie
    const cookieToken = req.cookies?.csrf_token || ((): string | undefined => {
      const raw = req.headers?.cookie;
      if (!raw) return undefined;
      const parts = raw.split(';').map((p) => p.trim());
      for (const part of parts) {
        if (part.startsWith('csrf_token=')) {
          return part.substring('csrf_token='.length);
        }
      }
      return undefined;
    })();
    
    // Obter token do header ou body
    const headerToken = req.get('X-CSRF-Token') || req.body?._csrf;
    
    // Validar presença dos tokens
    if (!cookieToken) {
      logWarn('Tentativa de requisição sem token CSRF no cookie', {
        method: req.method,
        path: req.path,
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      
      throw new AuthenticationError('Token CSRF ausente no cookie');
    }
    
    if (!headerToken) {
      logWarn('Tentativa de requisição sem token CSRF no header', {
        method: req.method,
        path: req.path,
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      
      throw new AuthenticationError('Token CSRF ausente no header');
    }
    
    // Validar tamanho dos tokens (64 caracteres hex)
    if (cookieToken.length !== 64 || headerToken.length !== 64) {
      logWarn('Token CSRF com tamanho inválido', {
        method: req.method,
        path: req.path,
        cookieLength: cookieToken.length,
        headerLength: headerToken.length,
      });
      
      throw new AuthenticationError('Token CSRF com formato inválido');
    }
    
    // Comparar tokens usando timing-safe comparison
    // Previne timing attacks
    try {
      const cookieBuffer = Buffer.from(cookieToken, 'hex');
      const headerBuffer = Buffer.from(headerToken, 'hex');
      
      if (!crypto.timingSafeEqual(cookieBuffer, headerBuffer)) {
        logWarn('Token CSRF inválido - tokens não coincidem', {
          method: req.method,
          path: req.path,
          ip: req.ip,
        });
        
        throw new AuthenticationError('Token CSRF inválido');
      }
    } catch (error) {
      // Se não conseguir criar buffers, tokens são inválidos
      logWarn('Token CSRF inválido - erro ao comparar', {
        method: req.method,
        path: req.path,
        error: error instanceof Error ? error.message : 'Unknown',
      });
      
      throw new AuthenticationError('Token CSRF inválido');
    }
    
    // Token válido, continuar
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Middleware combinado: gera e valida CSRF
 * Para rotas que precisam de ambos
 * 
 * - GET: Gera token
 * - POST/PUT/DELETE: Valida token
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  // Se é GET, apenas gera token
  if (req.method === 'GET') {
    return setCsrfToken(req, res, next);
  }
  
  // Se é POST/PUT/DELETE, valida token
  return validateCsrfToken(req, res, next);
}

/**
 * Middleware para limpar token CSRF (logout)
 */
export function clearCsrfToken(req: Request, res: Response, next: NextFunction): void {
  res.clearCookie('csrf_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });
  
  logInfo('Token CSRF limpo', {
    path: req.path,
  });
  
  next();
}
