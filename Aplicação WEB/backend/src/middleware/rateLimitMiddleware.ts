/**
 * Middleware de Rate Limiting
 * Protege contra abuso de APIs e ataques DDoS
 */

import rateLimit from 'express-rate-limit';
import { logWarn } from '../utils/logger';

/**
 * Rate limiter geral para todas as rotas da API
 * 100 requisições por 15 minutos por IP
 */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // 100 requisições por janela
  message: {
    error: 'Muitas requisições deste IP, tente novamente em 15 minutos',
  },
  standardHeaders: true, // Retorna info de rate limit nos headers `RateLimit-*`
  legacyHeaders: false, // Desabilita headers `X-RateLimit-*`
  handler: (req, res) => {
    logWarn('Rate limit excedido', {
      ip: req.ip,
      path: req.path,
      method: req.method,
    });
    res.status(429).json({
      error: 'Muitas requisições deste IP, tente novamente em 15 minutos',
    });
  },
});

/**
 * Rate limiter estrito para autenticação
 * 5 tentativas por 15 minutos por IP
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // 5 tentativas por janela
  message: {
    error: 'Muitas tentativas de login, tente novamente em 15 minutos',
  },
  skipSuccessfulRequests: true, // Não conta requisições bem-sucedidas
  handler: (req, res) => {
    logWarn('Rate limit de autenticação excedido', {
      ip: req.ip,
      path: req.path,
      email: req.body?.email,
    });
    res.status(429).json({
      error: 'Muitas tentativas de login, tente novamente em 15 minutos',
    });
  },
});

/**
 * Rate limiter para chatbot
 * 30 mensagens por 1 minuto por IP (padrão do express-rate-limit)
 * Nota: Usa IP padrão que já suporta IPv6 corretamente
 */
export const chatbotLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 30, // 30 mensagens por minuto
  message: {
    error: 'Muitas mensagens enviadas, aguarde um momento',
  },
  // Removido keyGenerator customizado para usar o padrão (suporta IPv6)
  handler: (req, res) => {
    const user = (req as any).user;
    logWarn('Rate limit do chatbot excedido', {
      userId: user?.userId,
      ip: req.ip,
    });
    res.status(429).json({
      error: 'Muitas mensagens enviadas, aguarde um momento',
    });
  },
});

/**
 * Rate limiter para exportação de dados
 * 10 exportações por hora por IP (padrão do express-rate-limit)
 * Nota: Usa IP padrão que já suporta IPv6 corretamente
 */
export const exportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 10, // 10 exportações por hora
  message: {
    error: 'Limite de exportações atingido, tente novamente em 1 hora',
  },
  // Removido keyGenerator customizado para usar o padrão (suporta IPv6)
  handler: (req, res) => {
    const user = (req as any).user;
    logWarn('Rate limit de exportação excedido', {
      userId: user?.userId,
      ip: req.ip,
    });
    res.status(429).json({
      error: 'Limite de exportações atingido, tente novamente em 1 hora',
    });
  },
});

/**
 * Rate limiter para criação de recursos
 * 20 criações por 5 minutos por IP (padrão do express-rate-limit)
 * Nota: Usa IP padrão que já suporta IPv6 corretamente
 */
export const createResourceLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutos
  max: 20, // 20 criações por janela
  message: {
    error: 'Muitas criações em pouco tempo, aguarde alguns minutos',
  },
  // Removido keyGenerator customizado para usar o padrão (suporta IPv6)
  handler: (req, res) => {
    const user = (req as any).user;
    logWarn('Rate limit de criação excedido', {
      userId: user?.userId,
      ip: req.ip,
      path: req.path,
    });
    res.status(429).json({
      error: 'Muitas criações em pouco tempo, aguarde alguns minutos',
    });
  },
});
