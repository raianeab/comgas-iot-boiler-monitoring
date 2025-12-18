/**
 * Sistema de Logging Estruturado com Winston
 * 
 * Substitui console.log/error por sistema de logging profissional que:
 * - Salva logs em arquivos para persistência
 * - Formata logs de forma estruturada (JSON em arquivos)
 * - Separa logs por nível (error, warn, info, http, debug)
 * - Rotaciona arquivos automaticamente (max 5MB, 5 arquivos)
 * - Ajusta nível de log baseado no ambiente
 * 
 * Benefícios:
 * - Auditoria: Logs persistentes para compliance
 * - Debugging: Stack traces completos em erros
 * - Performance: Análise de duração de requisições
 * - Segurança: Rastreamento de tentativas de acesso
 */

import winston from 'winston';
import path from 'node:path';

/**
 * Níveis de log customizados
 * 
 * Ordem de prioridade (0 = mais importante):
 * - error: Erros críticos que requerem atenção
 * - warn: Avisos que podem indicar problemas
 * - info: Informações gerais sobre operações
 * - http: Requisições HTTP (auditoria)
 * - debug: Informações detalhadas (apenas desenvolvimento)
 */
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

/**
 * Cores para cada nível no console
 * 
 * Facilita identificação visual de diferentes tipos de log
 * durante desenvolvimento.
 */
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue',
};

winston.addColors(colors);

/**
 * Formato para console (desenvolvimento)
 * 
 * Formato legível com cores e timestamps para facilitar
 * leitura durante desenvolvimento.
 */
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp} [${info.level}]: ${info.message}`
  )
);

/**
 * Formato para arquivo (produção)
 * 
 * Formato JSON estruturado para facilitar parsing e análise
 * por ferramentas de log aggregation (ELK, Splunk, etc).
 */
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }), // Inclui stack traces
  winston.format.json() // Formato JSON para parsing
);

/**
 * Determina nível de log baseado no ambiente
 * 
 * Desenvolvimento: debug (mais verboso)
 * Produção: info (apenas informações importantes)
 */
const level = () => {
  const env = process.env.NODE_ENV || 'development';
  const isDevelopment = env === 'development';
  return isDevelopment ? 'debug' : 'info';
};

// Diretório onde logs serão salvos
const logsDir = path.join(__dirname, '../../logs');

/**
 * Configuração de transports (destinos dos logs)
 * 
 * Logs são enviados para múltiplos destinos:
 * - Console: Para desenvolvimento e debugging
 * - error.log: Apenas erros (fácil identificação de problemas)
 * - combined.log: Todos os logs (auditoria completa)
 * 
 * Rotação automática: arquivos maiores que 5MB são rotacionados,
 * mantendo até 5 arquivos históricos.
 */
const transports = [
  // Console sempre ativo para desenvolvimento
  new winston.transports.Console({
    format: consoleFormat,
  }),
  
  // Arquivo apenas de erros (fácil identificação de problemas)
  new winston.transports.File({
    filename: path.join(logsDir, 'error.log'),
    level: 'error', // Apenas erros
    format: fileFormat,
    maxsize: 5242880, // 5MB antes de rotacionar
    maxFiles: 5, // Manter até 5 arquivos históricos
  }),
  
  // Arquivo combinado (todos os níveis)
  new winston.transports.File({
    filename: path.join(logsDir, 'combined.log'),
    format: fileFormat,
    maxsize: 5242880, // 5MB
    maxFiles: 5,
  }),
];

/**
 * Logger principal do Winston
 * 
 * Configurado com níveis customizados, transports múltiplos
 * e formatação apropriada para cada destino.
 * 
 * exitOnError: false previne que erros no logger quebrem a aplicação.
 */
const logger = winston.createLogger({
  level: level(),
  levels,
  transports,
  exitOnError: false, // Não encerrar aplicação se logger falhar
});

/**
 * Logger para requisições HTTP
 */
export const logHttp = (message: string, meta?: any) => {
  logger.http(message, meta);
};

/**
 * Logger para informações gerais
 */
export const logInfo = (message: string, meta?: any) => {
  logger.info(message, meta);
};

/**
 * Logger para avisos
 */
export const logWarn = (message: string, meta?: any) => {
  logger.warn(message, meta);
};

/**
 * Logger para erros
 */
export const logError = (message: string, error?: any, meta?: any) => {
  logger.error(message, {
    error: error?.message || error,
    stack: error?.stack,
    ...meta,
  });
};

/**
 * Logger para debug (apenas em desenvolvimento)
 */
export const logDebug = (message: string, meta?: any) => {
  logger.debug(message, meta);
};

export default logger;
