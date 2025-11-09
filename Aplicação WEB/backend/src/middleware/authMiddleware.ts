import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { AuthenticationError } from '../utils/errors';
import { logWarn } from '../utils/logger';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET não está definida no arquivo .env. Configure antes de iniciar o servidor.');
}

// Validar tamanho mínimo do JWT_SECRET (mesma validação do authService)
if (JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET deve ter no mínimo 32 caracteres para segurança adequada');
}

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    role: string;
    deviceId?: number;
  };
}

/**
 * Middleware de autenticação JWT
 * Verifica o token e anexa informações do usuário ao req.user
 */
export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers['authorization'];
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Token não fornecido');
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      throw new AuthenticationError('Token não fornecido');
    }

    // 🔒 SEGURANÇA: Validação completa do JWT com algoritmo, issuer e audience
    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256'], // Apenas HS256 é permitido
      issuer: 'thermoflow-api', // Validar emissor
      audience: 'thermoflow-client', // Validar destinatário
    }) as {
      userId: string;
      role: string;
      deviceId?: number;
    };

    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof AuthenticationError) {
      logWarn('Tentativa de acesso com token inválido', {
        error: error.message,
        path: req.path,
        ip: req.ip,
      });
      res.status(error.statusCode).json({ error: error.message });
      return;
    }

    if (error instanceof jwt.TokenExpiredError) {
      logWarn('Tentativa de acesso com token expirado', {
        path: req.path,
        ip: req.ip,
      });
      res.status(401).json({ error: 'Token expirado' });
      return;
    }

    if (error instanceof jwt.JsonWebTokenError) {
      logWarn('Tentativa de acesso com token inválido', {
        error: error.message,
        path: req.path,
        ip: req.ip,
      });
      res.status(403).json({ error: 'Token inválido' });
      return;
    }

    // Erro inesperado
    logWarn('Erro inesperado ao verificar token', {
      error: error instanceof Error ? error.message : 'Unknown error',
      path: req.path,
      ip: req.ip,
    });
    res.status(500).json({ error: 'Erro ao verificar token' });
  }
};
