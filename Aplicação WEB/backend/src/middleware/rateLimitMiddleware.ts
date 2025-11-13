/**
 * Middleware de Rate Limiting
 * 
 * Implementa limitação de taxa de requisições para proteger contra:
 * - Ataques de força bruta
 * - DDoS (Distributed Denial of Service)
 * - Abuso de recursos do servidor
 * 
 * Diferentes endpoints têm limites diferentes baseados em seu uso esperado:
 * - Autenticação: Limite baixo (5 tentativas) para prevenir brute force
 * - Chatbot: Limite médio (30/min) para prevenir spam
 * - Exportação: Limite baixo (10/hora) pois é operação pesada
 * - Geral: Limite alto (100/15min) para uso normal
 */

import rateLimit from 'express-rate-limit';
import { logWarn, logInfo } from '../utils/logger';

// Store compartilhado para permitir reset
const MemoryStore = require('express-rate-limit').MemoryStore;

// Stores para permitir reset
const generalStore = new MemoryStore();
const authStore = new MemoryStore();
const chatbotStore = new MemoryStore();
const exportStore = new MemoryStore();
const createResourceStore = new MemoryStore();

/**
 * Rate limiter geral para todas as rotas da API
 * 
 * Limite: 100 requisições por 15 minutos por IP
 * 
 * Este é o limite padrão aplicado a todas as rotas /api.
 * Rotas específicas podem ter limites mais restritivos.
 * 
 * IMPORTANTE: Usuários autenticados não têm rate limit aplicado.
 */
export const generalLimiter = rateLimit({
  store: generalStore,
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // 100 requisições por janela
  message: {
    error: 'Muitas requisições deste IP, tente novamente em 15 minutos',
  },
  standardHeaders: true, // Retorna info de rate limit nos headers `RateLimit-*`
  legacyHeaders: false, // Desabilita headers `X-RateLimit-*`
  skip: (req) => {
    // Pular rate limit se o usuário estiver autenticado
    return !!(req as any).user;
  },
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
 * 
 * Limite: 5 tentativas por 15 minutos por IP
 * 
 * Limite baixo previne ataques de força bruta em login.
 * skipSuccessfulRequests: true significa que logins bem-sucedidos
 * não contam para o limite, permitindo uso normal após autenticação.
 */
export const authLimiter = rateLimit({
  store: authStore,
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
 * 
 * Limite: 30 mensagens por minuto por IP
 * 
 * Limite médio permite uso normal do chatbot enquanto previne spam.
 * Chatbot pode gerar respostas longas, então limite por minuto é apropriado.
 * 
 * IMPORTANTE: Usuários autenticados não têm rate limit aplicado.
 */
export const chatbotLimiter = rateLimit({
  store: chatbotStore,
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 30, // 30 mensagens por minuto
  message: {
    error: 'Muitas mensagens enviadas, aguarde um momento',
  },
  skip: (req) => {
    // Pular rate limit se o usuário estiver autenticado
    return !!(req as any).user;
  },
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
 * 
 * Limite: 10 exportações por hora por IP
 * 
 * Limite baixo pois exportação é operação pesada que:
 * - Processa grandes volumes de dados
 * - Gera arquivos (CSV/XLSX)
 * - Consome recursos significativos do servidor
 * 
 * IMPORTANTE: Usuários autenticados não têm rate limit aplicado.
 */
export const exportLimiter = rateLimit({
  store: exportStore,
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 10, // 10 exportações por hora
  message: {
    error: 'Limite de exportações atingido, tente novamente em 1 hora',
  },
  skip: (req) => {
    // Pular rate limit se o usuário estiver autenticado
    return !!(req as any).user;
  },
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
 * Rate limiter para criação de recursos (POST)
 * 
 * Limite: 20 criações por 5 minutos por IP
 * 
 * Aplica-se a operações de criação (regras de alarme, etc).
 * Previne criação massiva de recursos que poderia sobrecarregar o sistema.
 * 
 * IMPORTANTE: Usuários autenticados não têm rate limit aplicado.
 */
export const createResourceLimiter = rateLimit({
  store: createResourceStore,
  windowMs: 5 * 60 * 1000, // 5 minutos
  max: 20, // 20 criações por janela
  message: {
    error: 'Muitas criações em pouco tempo, aguarde alguns minutos',
  },
  skip: (req) => {
    // Pular rate limit se o usuário estiver autenticado
    return !!(req as any).user;
  },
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

// Funções de reset removidas - rate limits são resetados automaticamente quando o servidor reinicia
// Os stores são em memória, então bloqueios temporários expiram naturalmente após a janela de tempo
