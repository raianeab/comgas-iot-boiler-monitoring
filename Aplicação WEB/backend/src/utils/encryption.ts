/**
 * Utilitários de Criptografia
 * Implementa criptografia segura para dados sensíveis
 * Proteção contra OWASP #2: Cryptographic Failures
 */

import crypto from 'crypto';
import CryptoJS from 'crypto-js';

/**
 * Chave de criptografia (deve estar no .env)
 * NUNCA hardcode chaves no código!
 */
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
const ENCRYPTION_ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // Para AES, o IV é sempre 16 bytes
const AUTH_TAG_LENGTH = 16; // GCM auth tag length

/**
 * Valida se a chave de criptografia está configurada
 */
function validateEncryptionKey(): string {
  if (!ENCRYPTION_KEY) {
    throw new Error(
      'ENCRYPTION_KEY não está definida no .env. ' +
      'Gere uma chave segura com: openssl rand -hex 32'
    );
  }

  // Validar tamanho da chave (deve ser 32 bytes = 64 caracteres hex)
  if (ENCRYPTION_KEY.length !== 64) {
    throw new Error(
      'ENCRYPTION_KEY deve ter 64 caracteres (32 bytes em hex). ' +
      'Gere uma nova com: openssl rand -hex 32'
    );
  }

  return ENCRYPTION_KEY;
}

/**
 * Criptografa dados sensíveis usando AES-256-GCM
 * GCM fornece autenticação além de criptografia
 * 
 * @param plaintext - Texto a ser criptografado
 * @returns String no formato: iv:authTag:encrypted (tudo em hex)
 */
export function encrypt(plaintext: string): string {
  const key = validateEncryptionKey();
  
  // Gerar IV aleatório (nunca reutilizar!)
  const iv = crypto.randomBytes(IV_LENGTH);
  
  // Criar cipher
  const cipher = crypto.createCipheriv(
    ENCRYPTION_ALGORITHM,
    Buffer.from(key, 'hex'),
    iv
  );
  
  // Criptografar
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  // Obter auth tag (GCM)
  const authTag = cipher.getAuthTag();
  
  // Retornar: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Descriptografa dados usando AES-256-GCM
 * 
 * @param encryptedData - String no formato: iv:authTag:encrypted
 * @returns Texto descriptografado
 */
export function decrypt(encryptedData: string): string {
  const key = validateEncryptionKey();
  
  // Separar componentes
  const parts = encryptedData.split(':');
  if (parts.length !== 3) {
    throw new Error('Formato de dados criptografados inválido');
  }
  
  const [ivHex, authTagHex, encrypted] = parts;
  
  // Converter de hex para Buffer
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  
  // Criar decipher
  const decipher = crypto.createDecipheriv(
    ENCRYPTION_ALGORITHM,
    Buffer.from(key, 'hex'),
    iv
  );
  
  // Definir auth tag
  decipher.setAuthTag(authTag);
  
  // Descriptografar
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

/**
 * Gera um hash seguro de uma string (one-way)
 * Útil para tokens, identificadores, etc.
 * 
 * @param data - Dados a serem hasheados
 * @returns Hash SHA-256 em hex
 */
export function hash(data: string): string {
  return crypto
    .createHash('sha256')
    .update(data)
    .digest('hex');
}

/**
 * Gera um hash HMAC (Hash-based Message Authentication Code)
 * Útil para verificar integridade de mensagens
 * 
 * @param data - Dados a serem hasheados
 * @param secret - Chave secreta (opcional, usa ENCRYPTION_KEY se não fornecida)
 * @returns HMAC SHA-256 em hex
 */
export function hmac(data: string, secret?: string): string {
  const key = secret || validateEncryptionKey();
  
  return crypto
    .createHmac('sha256', key)
    .update(data)
    .digest('hex');
}

/**
 * Gera uma string aleatória criptograficamente segura
 * Útil para tokens, IDs, etc.
 * 
 * @param length - Tamanho em bytes (padrão: 32)
 * @returns String aleatória em hex
 */
export function generateSecureRandom(length: number = 32): string {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Gera uma chave de API segura
 * Formato: prefix_randomString
 * 
 * @param prefix - Prefixo para identificar o tipo de chave
 * @returns Chave de API
 */
export function generateApiKey(prefix: string = 'sk'): string {
  const random = generateSecureRandom(32);
  return `${prefix}_${random}`;
}

/**
 * Compara duas strings de forma segura contra timing attacks
 * 
 * @param a - Primeira string
 * @param b - Segunda string
 * @returns true se as strings são iguais
 */
export function secureCompare(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  
  return crypto.timingSafeEqual(
    Buffer.from(a),
    Buffer.from(b)
  );
}

/**
 * Criptografa dados para armazenamento no banco de dados
 * Adiciona timestamp para rastreamento
 * 
 * @param data - Dados a serem criptografados
 * @returns Dados criptografados com metadata
 */
export function encryptForStorage(data: any): string {
  const payload = {
    data,
    timestamp: new Date().toISOString(),
    version: '1.0',
  };
  
  return encrypt(JSON.stringify(payload));
}

/**
 * Descriptografa dados do banco de dados
 * 
 * @param encryptedData - Dados criptografados
 * @returns Dados originais
 */
export function decryptFromStorage(encryptedData: string): any {
  const decrypted = decrypt(encryptedData);
  const payload = JSON.parse(decrypted);
  
  return payload.data;
}

/**
 * Mascara dados sensíveis para logs
 * 
 * @param data - Dados a serem mascarados
 * @param visibleChars - Número de caracteres visíveis no início e fim
 * @returns Dados mascarados
 */
export function maskSensitiveData(data: string, visibleChars: number = 4): string {
  if (data.length <= visibleChars * 2) {
    return '*'.repeat(data.length);
  }
  
  const start = data.substring(0, visibleChars);
  const end = data.substring(data.length - visibleChars);
  const masked = '*'.repeat(data.length - (visibleChars * 2));
  
  return `${start}${masked}${end}`;
}

/**
 * Valida força de senha
 * 
 * @param password - Senha a ser validada
 * @returns Objeto com resultado da validação
 */
export function validatePasswordStrength(password: string): {
  isValid: boolean;
  errors: string[];
  strength: 'weak' | 'medium' | 'strong';
} {
  const errors: string[] = [];
  let score = 0;

  // Tamanho mínimo
  if (password.length < 8) {
    errors.push('Senha deve ter no mínimo 8 caracteres');
  } else {
    score++;
  }

  // Letra maiúscula
  if (!/[A-Z]/.test(password)) {
    errors.push('Senha deve conter pelo menos uma letra maiúscula');
  } else {
    score++;
  }

  // Letra minúscula
  if (!/[a-z]/.test(password)) {
    errors.push('Senha deve conter pelo menos uma letra minúscula');
  } else {
    score++;
  }

  // Número
  if (!/[0-9]/.test(password)) {
    errors.push('Senha deve conter pelo menos um número');
  } else {
    score++;
  }

  // Caractere especial
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Senha deve conter pelo menos um caractere especial');
  } else {
    score++;
  }

  // Determinar força
  let strength: 'weak' | 'medium' | 'strong';
  if (score <= 2) {
    strength = 'weak';
  } else if (score <= 4) {
    strength = 'medium';
  } else {
    strength = 'strong';
  }

  return {
    isValid: errors.length === 0,
    errors,
    strength,
  };
}
