/**
 * Configuração Segura de CORS
 * Previne requisições cross-origin indevidas
 * Parte da proteção contra Broken Access Control (OWASP #1)
 */

import { CorsOptions } from 'cors';
import { logWarn } from '../utils/logger';

/**
 * Lista de origens permitidas
 * Em produção, deve conter apenas domínios confiáveis
 */
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:8080',
  // Adicione aqui os domínios de produção
  // 'https://seu-dominio.com',
  // 'https://app.seu-dominio.com',
];

/**
 * Configuração CORS segura
 */
export const corsOptions: CorsOptions = {
  /**
   * Função que valida a origem da requisição
   */
  origin: (origin, callback) => {
    // Permitir requisições sem origin (ex: Postman, curl)
    // Em produção, considere remover isso
    if (!origin) {
      return callback(null, true);
    }

    // Verificar se a origem está na lista de permitidas
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logWarn('Tentativa de acesso CORS de origem não permitida', {
        origin,
        allowedOrigins,
      });
      callback(new Error('Origem não permitida pelo CORS'));
    }
  },

  /**
   * Métodos HTTP permitidos
   */
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],

  /**
   * Headers permitidos
   */
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
  ],

  /**
   * Headers expostos ao cliente
   */
  exposedHeaders: [
    'Content-Length',
    'Content-Type',
    'RateLimit-Limit',
    'RateLimit-Remaining',
    'RateLimit-Reset',
  ],

  /**
   * Permitir credenciais (cookies, authorization headers)
   */
  credentials: true,

  /**
   * Tempo de cache do preflight (OPTIONS)
   * 24 horas = 86400 segundos
   */
  maxAge: 86400,

  /**
   * Retornar status 204 para OPTIONS (preflight)
   */
  optionsSuccessStatus: 204,
};

/**
 * Middleware adicional para validar origem em requisições específicas
 */
export const validateOrigin = (req: any, res: any, next: any) => {
  const origin = req.get('origin');

  // Se não há origin, permitir (requisições do mesmo domínio)
  if (!origin) {
    return next();
  }

  // Verificar se a origem está permitida
  if (!allowedOrigins.includes(origin)) {
    logWarn('Requisição bloqueada - origem não permitida', {
      origin,
      path: req.path,
      method: req.method,
      ip: req.ip,
    });
    return res.status(403).json({
      error: 'Origem não permitida',
    });
  }

  next();
};
