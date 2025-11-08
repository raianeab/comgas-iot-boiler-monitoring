/**
 * Sistema de Logging Estruturado com Winston
 * Substitui console.log/error por logs estruturados e persistentes
 */

import winston from 'winston';
import path from 'path';

// Definir níveis de log customizados
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Cores para cada nível (console)
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue',
};

winston.addColors(colors);

// Formato para console (desenvolvimento)
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp} [${info.level}]: ${info.message}`
  )
);

// Formato para arquivo (produção)
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Determinar nível de log baseado no ambiente
const level = () => {
  const env = process.env.NODE_ENV || 'development';
  const isDevelopment = env === 'development';
  return isDevelopment ? 'debug' : 'info';
};

// Criar diretório de logs se não existir
const logsDir = path.join(__dirname, '../../logs');

// Configurar transports
const transports = [
  // Console (sempre ativo)
  new winston.transports.Console({
    format: consoleFormat,
  }),
  
  // Arquivo de erros
  new winston.transports.File({
    filename: path.join(logsDir, 'error.log'),
    level: 'error',
    format: fileFormat,
    maxsize: 5242880, // 5MB
    maxFiles: 5,
  }),
  
  // Arquivo combinado (todos os logs)
  new winston.transports.File({
    filename: path.join(logsDir, 'combined.log'),
    format: fileFormat,
    maxsize: 5242880, // 5MB
    maxFiles: 5,
  }),
];

// Criar logger
const logger = winston.createLogger({
  level: level(),
  levels,
  transports,
  exitOnError: false,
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
