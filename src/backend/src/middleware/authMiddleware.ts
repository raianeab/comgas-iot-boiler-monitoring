/**
 * Middleware de Autenticação JWT
 * 
 * Implementa autenticação baseada em tokens JWT (JSON Web Tokens) para proteger
 * rotas que requerem usuário autenticado. Este middleware:
 * 
 * 1. Extrai o token do header Authorization (formato: "Bearer <token>")
 * 2. Valida o token usando o segredo JWT
 * 3. Verifica algoritmo, issuer e audience para prevenir token forgery
 * 4. Anexa informações do usuário ao objeto req para uso nos controllers
 * 
 * Segurança:
 * - Validação estrita do algoritmo (apenas HS256)
 * - Verificação de issuer e audience previne tokens de outros sistemas
 * - Tratamento específico de erros (expirado, inválido, ausente)
 * - Logging de tentativas de acesso não autorizadas
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { AuthenticationError } from '../utils/errors';
import { logWarn } from '../utils/logger';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;

// Validação do JWT_SECRET na inicialização - falha rápida se não configurado
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET não está definida no arquivo .env. Configure antes de iniciar o servidor.');
}

// Tamanho mínimo de 32 caracteres garante entropia suficiente para segurança
// Segredo curto é vulnerável a brute force attacks
if (JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET deve ter no mínimo 32 caracteres para segurança adequada');
}

/**
 * Extensão da interface Request do Express
 * Adiciona propriedade user com informações do usuário autenticado
 */
export interface AuthRequest extends Request {
  user?: {
    userId: string;
    role: string;
    deviceId?: number; // Opcional - usado para autenticação de dispositivos IoT
  };
}

/**
 * Middleware de autenticação JWT
 * 
 * Verifica o token JWT no header Authorization e anexa informações do usuário
 * ao req.user. Se o token for inválido, retorna erro 401/403.
 * 
 * @throws {AuthenticationError} Se o token não for fornecido ou for inválido
 */
export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers['authorization'];
    
    // Verificar formato do header (deve ser "Bearer <token>")
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Token não fornecido');
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      throw new AuthenticationError('Token não fornecido');
    }

    /**
     * Validação completa do JWT com múltiplas camadas de segurança:
     * - algorithms: Restringe apenas HS256 (previne algorithm confusion attacks)
     * - issuer: Valida que o token foi emitido por este sistema
     * - audience: Valida que o token é para este cliente
     * 
     * Essas validações previnem uso de tokens de outros sistemas ou tokens
     * modificados maliciosamente.
     */
    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'thermoflow-api',
      audience: 'thermoflow-client',
    }) as {
      userId: string;
      role: string;
      deviceId?: number;
    };

    // Anexar informações do usuário ao request para uso nos controllers
    req.user = decoded;
    next();
  } catch (error) {
    /**
     * Tratamento específico de diferentes tipos de erro JWT
     * Cada tipo de erro retorna status code apropriado para melhor UX
     */
    
    if (error instanceof AuthenticationError) {
      // Erro customizado da aplicação (token ausente, formato inválido)
      logWarn('Tentativa de acesso com token inválido', {
        error: error.message,
        path: req.path,
        ip: req.ip,
      });
      res.status(error.statusCode).json({ error: error.message });
      return;
    }

    if (error instanceof jwt.TokenExpiredError) {
      // Token válido mas expirado - cliente precisa renovar
      logWarn('Tentativa de acesso com token expirado', {
        path: req.path,
        ip: req.ip,
      });
      res.status(401).json({ error: 'Token expirado' });
      return;
    }

    if (error instanceof jwt.JsonWebTokenError) {
      // Token malformado ou assinatura inválida
      logWarn('Tentativa de acesso com token inválido', {
        error: error.message,
        path: req.path,
        ip: req.ip,
      });
      res.status(403).json({ error: 'Token inválido' });
      return;
    }

    // Erro inesperado - não deveria acontecer, mas logamos para debugging
    logWarn('Erro inesperado ao verificar token', {
      error: error instanceof Error ? error.message : 'Unknown error',
      path: req.path,
      ip: req.ip,
    });
    res.status(500).json({ error: 'Erro ao verificar token' });
  }
};

export const authenticateIfPresent = (req: AuthRequest, _res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'thermoflow-api',
      audience: 'thermoflow-client',
    }) as {
      userId: string;
      role: string;
      deviceId?: number;
    };
    req.user = decoded;
  } catch {
  } finally {
    next();
  }
};
