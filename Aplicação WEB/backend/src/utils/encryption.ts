/**
 * Utilitários de Criptografia
 * Implementa criptografia segura para dados sensíveis
 * Proteção contra OWASP #2: Cryptographic Failures
 */

import crypto from 'crypto';
import zxcvbn from 'zxcvbn';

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
 * 🔒 SEGURANÇA: Validação rigorosa de IV e auth tag
 * 
 * @param encryptedData - String no formato: iv:authTag:encrypted
 * @returns Texto descriptografado
 */
export function decrypt(encryptedData: string): string {
  const key = validateEncryptionKey();
  
  // Separar componentes
  const parts = encryptedData.split(':');
  if (parts.length !== 3) {
    throw new Error('Formato de dados criptografados inválido - esperado 3 partes separadas por ":"');
  }
  
  const [ivHex, authTagHex, encrypted] = parts;
  
  // Validar formato hex (todos devem ter pelo menos 1 caractere)
  if (!/^[0-9a-f]+$/i.test(ivHex) || !/^[0-9a-f]+$/i.test(authTagHex) || !/^[0-9a-f]+$/i.test(encrypted)) {
    throw new Error('Dados criptografados contêm caracteres inválidos (não-hex)');
  }
  
  // Converter de hex para Buffer
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  
  // Validar tamanhos
  if (iv.length !== IV_LENGTH) {
    throw new Error(`IV deve ter ${IV_LENGTH} bytes, recebido ${iv.length} bytes`);
  }
  
  if (authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error(`Auth tag deve ter ${AUTH_TAG_LENGTH} bytes, recebido ${authTag.length} bytes`);
  }
  
  try {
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
  } catch (error) {
    throw new Error(`Falha na descriptografia: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
  }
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
 * 🔒 SEGURANÇA: Chave secreta é OBRIGATÓRIA para evitar reutilização de ENCRYPTION_KEY
 * 
 * @param data - Dados a serem hasheados
 * @param secret - Chave secreta (OBRIGATÓRIA)
 * @returns HMAC SHA-256 em hex
 */
export function hmac(data: string, secret: string): string {
  if (!secret) {
    throw new Error('HMAC requer uma chave secreta específica. Não reutilize ENCRYPTION_KEY.');
  }
  
  return crypto
    .createHmac('sha256', secret)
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
 * 🔒 SEGURANÇA: Tratamento robusto de erros e validação de estrutura
 * 
 * @param encryptedData - Dados criptografados
 * @returns Dados originais
 */
export function decryptFromStorage(encryptedData: string): any {
  try {
    const decrypted = decrypt(encryptedData);
    
    let payload;
    try {
      payload = JSON.parse(decrypted);
    } catch (jsonError) {
      throw new Error('Dados descriptografados não são JSON válido');
    }
    
    // Validar estrutura esperada
    if (!payload || typeof payload !== 'object') {
      throw new Error('Estrutura de dados inválida');
    }
    
    if (!('data' in payload)) {
      throw new Error('Campo "data" não encontrado na estrutura');
    }
    
    if (!payload.timestamp || !payload.version) {
      throw new Error('Metadados obrigatórios ausentes (timestamp, version)');
    }
    
    return payload.data;
  } catch (error) {
    throw new Error(`Falha ao descriptografar dados do storage: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
  }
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
 * Lista de senhas comuns/fracas para verificação adicional
 */
const COMMON_PASSWORDS = [
  'password', 'senha', 'admin', 'administrador',
  '123456', '12345678', 'qwerty', 'abc123',
  'password123', 'senha123', 'admin123',
  'thermoflow', 'comgas', 'prototype',
];

/**
 * Valida força de senha usando múltiplas verificações
 * 🔒 SEGURANÇA: Inclui verificação contra senhas comuns e análise avançada
 * 
 * @param password - Senha a ser validada
 * @returns Objeto com resultado da validação
 */
export function validatePasswordStrength(password: string): {
  isValid: boolean;
  errors: string[];
  strength: 'weak' | 'medium' | 'strong';
  score: number;
  feedback: string[];
} {
  const errors: string[] = [];
  const feedback: string[] = [];
  let score = 0;

  // 1. Verificações básicas
  if (password.length < 8) {
    errors.push('Senha deve ter no mínimo 8 caracteres');
  } else if (password.length >= 12) {
    score += 2; // Bonus para senhas longas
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

  // 2. Verificar senhas comuns
  const lowerPassword = password.toLowerCase();
  for (const commonPassword of COMMON_PASSWORDS) {
    if (lowerPassword.includes(commonPassword.toLowerCase())) {
      errors.push(`Senha não pode conter "${commonPassword}"`);
      score = Math.max(0, score - 2); // Penalidade severa
      break;
    }
  }

  // 3. Verificar padrões simples
  if (/^(.)\1+$/.test(password)) {
    errors.push('Senha não pode ser apenas caracteres repetidos');
    score = 0;
  }

  if (/^\d+$/.test(password)) {
    errors.push('Senha não pode ser apenas números');
    score = Math.max(0, score - 2);
  }

  if (/^[a-zA-Z]+$/.test(password)) {
    errors.push('Senha não pode ser apenas letras');
    score = Math.max(0, score - 1);
  }

  // 4. Análise avançada com zxcvbn
  const zxcvbnResult = zxcvbn(password);
  
  // Ajustar score baseado no zxcvbn
  if (zxcvbnResult.score === 0) {
    errors.push('Senha muito fraca - facilmente adivinhável');
    score = Math.max(0, score - 3);
  } else if (zxcvbnResult.score === 1) {
    feedback.push('Senha fraca - considere torná-la mais complexa');
    score = Math.max(0, score - 1);
  }

  // Adicionar feedback do zxcvbn
  if (zxcvbnResult.feedback.warning) {
    feedback.push(zxcvbnResult.feedback.warning);
  }
  
  zxcvbnResult.feedback.suggestions.forEach(suggestion => {
    feedback.push(suggestion);
  });

  // 5. Determinar força final
  let strength: 'weak' | 'medium' | 'strong';
  if (score <= 2 || zxcvbnResult.score <= 1) {
    strength = 'weak';
  } else if (score <= 4 || zxcvbnResult.score <= 2) {
    strength = 'medium';
  } else {
    strength = 'strong';
  }

  // Força mínima baseada no zxcvbn
  if (zxcvbnResult.score >= 3 && errors.length === 0) {
    strength = 'strong';
  }

  return {
    isValid: errors.length === 0 && zxcvbnResult.score >= 2,
    errors,
    strength,
    score: Math.max(score, zxcvbnResult.score),
    feedback,
  };
}
