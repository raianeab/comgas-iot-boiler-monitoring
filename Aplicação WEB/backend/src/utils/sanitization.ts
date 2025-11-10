/**
 * Utilitários de Sanitização de Inputs
 * Previne XSS, SQL Injection e outros ataques
 */

import xss from 'xss';
import validator from 'validator';

/**
 * Sanitiza string removendo tags HTML e scripts maliciosos
 */
export const sanitizeString = (input: string): string => {
  if (typeof input !== 'string') return input;
  
  // Remove tags HTML e scripts
  return xss(input, {
    whiteList: {}, // Não permite nenhuma tag HTML
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
  });
};

/**
 * Sanitiza email
 */
export const sanitizeEmail = (email: string): string => {
  if (typeof email !== 'string') return email;
  
  // Normaliza e valida email
  const normalized = validator.normalizeEmail(email) || email;
  return validator.isEmail(normalized) ? normalized : email;
};

/**
 * Sanitiza URL
 */
export const sanitizeUrl = (url: string): string => {
  if (typeof url !== 'string') return url;
  
  // Valida e sanitiza URL
  if (validator.isURL(url, { protocols: ['http', 'https'], require_protocol: true })) {
    return url;
  }
  
  return '';
};

/**
 * Sanitiza número de telefone
 */
export const sanitizePhone = (phone: string): string => {
  if (typeof phone !== 'string') return phone;
  
  // Remove tudo exceto números, +, -, (, )
  return phone.replace(/[^\d+\-()]/g, '');
};

/**
 * Sanitiza CEP
 */
export const sanitizeCEP = (cep: string): string => {
  if (typeof cep !== 'string') return cep;
  
  // Remove tudo exceto números e hífen
  return cep.replace(/[^\d-]/g, '');
};

/**
 * Sanitiza objeto recursivamente
 */
export const sanitizeObject = (obj: any): any => {
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === 'string') {
    return sanitizeString(obj);
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }
  
  if (typeof obj === 'object') {
    const sanitized: any = {};
    for (const key in obj) {
      // Usar Object.prototype.hasOwnProperty.call() para evitar erro
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        sanitized[key] = sanitizeObject(obj[key]);
      }
    }
    return sanitized;
  }
  
  return obj;
};

/**
 * Valida e sanitiza input de texto livre (como mensagens do chatbot)
 */
export const sanitizeTextInput = (text: string, maxLength: number = 2000): string => {
  if (typeof text !== 'string') return '';
  
  // Remove espaços extras
  let sanitized = text.trim();
  
  // Limita tamanho
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }
  
  // Remove caracteres de controle perigosos
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  
  // Sanitiza XSS
  sanitized = sanitizeString(sanitized);
  
  return sanitized;
};

/**
 * Valida se string contém apenas caracteres alfanuméricos e alguns especiais seguros
 */
export const isAlphanumericSafe = (input: string): boolean => {
  if (typeof input !== 'string') return false;
  
  // Permite letras, números, espaços, e alguns caracteres especiais seguros
  return /^[a-zA-Z0-9\s\-_.,!?@#$%&*()\[\]{}:;'"+=\/\\]+$/.test(input);
};

/**
 * Escapa caracteres especiais para SQL (prevenção adicional, use prepared statements!)
 */
export const escapeSqlString = (input: string): string => {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/'/g, "''")
    .replace(/\\/g, '\\\\')
    .replace(/\0/g, '\\0')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\x1a/g, '\\Z');
};

/**
 * Remove caracteres invisíveis e zero-width
 */
export const removeInvisibleChars = (input: string): string => {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/[\u200B-\u200D\uFEFF]/g, '') // Zero-width spaces
    .replace(/[\u202A-\u202E]/g, ''); // Text direction marks
};

/**
 * Sanitiza nome de arquivo
 */
export const sanitizeFilename = (filename: string): string => {
  if (typeof filename !== 'string') return '';
  
  // Remove caracteres perigosos de nome de arquivo
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '.') // Remove múltiplos pontos
    .substring(0, 255); // Limita tamanho
};
