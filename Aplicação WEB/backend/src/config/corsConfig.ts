/**
 * Configuração Segura de CORS (Cross-Origin Resource Sharing)
 * 
 * Controla quais origens podem fazer requisições à API, prevenindo:
 * - CSRF attacks via requisições cross-origin
 * - Acesso não autorizado de outros domínios
 * - Broken Access Control (OWASP Top 10 #1)
 * 
 * Em produção, a whitelist deve conter apenas domínios confiáveis.
 * Em desenvolvimento, localhost é permitido para facilitar desenvolvimento.
 */

import { CorsOptions } from 'cors';
import { logWarn } from '../utils/logger';

/**
 * Lista de origens permitidas (whitelist)
 * 
 * Apenas requisições dessas origens serão aceitas.
 * Em produção, substitua por domínios reais da aplicação.
 */
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:8080',
  'http://localhost:4173',
  'http://localhost:8081',
  // Adicione aqui os domínios de produção
  // 'https://seu-dominio.com',
  // 'https://app.seu-dominio.com',
];

/**
 * Configuração CORS segura
 * 
 * Define políticas de CORS restritivas que permitem apenas origens confiáveis.
 * Todas as configurações são explícitas para máxima segurança.
 */
export const corsOptions: CorsOptions = {
  /**
   * Validação de origem
   * 
   * Verifica se a origem da requisição está na whitelist.
   * Requisições sem origin (Postman, curl) são permitidas em desenvolvimento,
   * mas devem ser bloqueadas em produção para maior segurança.
   */
  origin: (origin, callback) => {
    // Permitir requisições sem origin (ferramentas de teste, mesmo domínio)
    // Em produção, considere remover para maior segurança
    if (!origin) {
      return callback(null, true);
    }

    // Verificar se origem está na whitelist
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      // Logar tentativa de acesso não autorizado
      logWarn('Tentativa de acesso CORS de origem não permitida', {
        origin,
        allowedOrigins,
      });
      callback(new Error('Origem não permitida pelo CORS'));
    }
  },

  /**
   * Métodos HTTP permitidos
   * 
   * Apenas métodos necessários são permitidos. OPTIONS é necessário
   * para requisições preflight do CORS.
   */
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],

  /**
   * Headers permitidos nas requisições
   * 
   * Lista explícita previne uso de headers maliciosos.
   * Authorization é necessário para JWT tokens.
   */
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
  ],

  /**
   * Headers expostos ao cliente via JavaScript
   * 
   * RateLimit-* headers permitem que o cliente saiba
   * quando está próximo do limite de requisições.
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
   * 
   * Necessário para autenticação JWT e cookies CSRF.
   * Quando true, Access-Control-Allow-Credentials é enviado.
   */
  credentials: true,

  /**
   * Tempo de cache do preflight (OPTIONS)
   * 
   * 24 horas reduz número de requisições preflight,
   * melhorando performance sem comprometer segurança.
   */
  maxAge: 86400, // 24 horas em segundos

  /**
   * Status code para requisições OPTIONS bem-sucedidas
   * 
   * 204 (No Content) é o padrão para preflight requests.
   */
  optionsSuccessStatus: 204,
};

/**
 * Middleware adicional para validação de origem
 * 
 * Pode ser usado em rotas específicas que precisam de validação
 * adicional além da configuração CORS padrão.
 * 
 * Útil para rotas críticas que requerem validação extra.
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
