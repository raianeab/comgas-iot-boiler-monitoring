/**
 * Serviço de Autenticação
 * 
 * Contém toda a lógica de negócio relacionada a autenticação e autorização.
 * Implementa medidas de segurança robustas seguindo OWASP Top 10:
 * 
 * - Hash de senhas com bcrypt (12 rounds)
 * - Validação de força de senha
 * - Prevenção de timing attacks
 * - Tokens JWT com validação estrita
 * - Logging de tentativas de login
 * 
 * Segue o princípio SRP (Single Responsibility Principle) - responsabilidade
 * única de autenticação, separada dos controllers.
 */

import pool from '../config/supabaseClient';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AuthenticationError, ConflictError, NotFoundError, ValidationError } from '../utils/errors';
import { validatePasswordStrength, maskSensitiveData } from '../utils/encryption';
import { logInfo, logWarn } from '../utils/logger';
import { normalizeRole } from '../utils/roleNormalizer';

/**
 * Configurações de segurança
 * 
 * Validação rigorosa na inicialização previne uso inseguro do sistema.
 * Falha rápida se configurações estiverem incorretas.
 */
const JWT_SECRET = process.env.JWT_SECRET;
// BCRYPT_ROUNDS aumentado de 10 para 12 para maior segurança
// Cada round dobra o tempo de hash, tornando brute force mais difícil
const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12');

if (!JWT_SECRET || typeof JWT_SECRET !== 'string') {
  throw new Error('JWT_SECRET não está definida no arquivo .env ou não é uma string válida');
}

// Tamanho mínimo de 32 caracteres garante entropia suficiente
// Segredos curtos são vulneráveis a brute force attacks
if (JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET deve ter no mínimo 32 caracteres para segurança adequada');
}

interface UserCredentials {
  email: string;
  password: string;
}

interface UserRegistrationData {
  email: string;
  password: string;
  fullName: string;
  role: 'admin' | 'engenheiro' | 'operador' | 'visualizador';
}

interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

interface LoginResult {
  token: string;
  user: AuthenticatedUser;
}

/**
 * Busca um usuário por email no banco de dados
 * 
 * Usa prepared statement para prevenir SQL injection.
 * Retorna null se usuário não encontrado (não lança erro).
 */
async function findUserByEmail(email: string) {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT id, email, password_hash, full_name, role, can_access_device_id FROM user_profiles WHERE email = $1',
      [email]
    );
    return result.rows[0] || null;
  } finally {
    client.release();
  }
}

/**
 * Verifica se um email já está cadastrado
 * 
 * Usado durante registro para prevenir duplicatas.
 * Retorna boolean para não expor informações sobre usuários existentes.
 */
async function checkEmailExists(email: string): Promise<boolean> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT id FROM user_profiles WHERE email = $1',
      [email]
    );
    return result.rows.length > 0;
  } finally {
    client.release();
  }
}

/**
 * Cria um novo usuário no banco de dados
 * 
 * Processo de criação:
 * 1. Valida força da senha (previne senhas fracas)
 * 2. Hash da senha com bcrypt (nunca armazena senha em texto plano)
 * 3. Insere no banco com UUID gerado automaticamente
 * 4. Loga criação (com dados mascarados para privacidade)
 * 
 * @throws {ValidationError} Se a senha não atender aos critérios de força
 */
async function createUser(userData: UserRegistrationData): Promise<AuthenticatedUser> {
  const client = await pool.connect();
  try {
    // Validar força da senha antes de processar
    // Previne criação de contas com senhas facilmente quebráveis
    const passwordValidation = validatePasswordStrength(userData.password);
    if (!passwordValidation.isValid) {
      throw new ValidationError(
        `Senha fraca: ${passwordValidation.errors.join(', ')}`
      );
    }

    // Hash da senha com bcrypt antes de armazenar
    // BCRYPT_ROUNDS=12 fornece bom equilíbrio entre segurança e performance
    const passwordHash = await bcrypt.hash(userData.password, BCRYPT_ROUNDS);
    
    const result = await client.query(
      `INSERT INTO user_profiles (id, email, password_hash, full_name, role)
       VALUES (gen_random_uuid(), $1, $2, $3, $4)
       RETURNING id, email, full_name, role`,
      [userData.email, passwordHash, userData.fullName, userData.role]
    );

    const newUser = result.rows[0];
    
    logInfo('Novo usuário criado', {
      userId: newUser.id,
      email: maskSensitiveData(newUser.email, 3),
      role: newUser.role,
      passwordStrength: passwordValidation.strength,
    });

    return {
      id: newUser.id,
      email: newUser.email,
      fullName: newUser.full_name,
      role: newUser.role,
    };
  } finally {
    client.release();
  }
}

/**
 * Gera um token JWT para o usuário
 * 
 * Implementa medidas de segurança:
 * - Algoritmo explícito (HS256) previne algorithm confusion attacks
 * - Issuer e audience validam origem e destino do token
 * - Expiração de 24h balanceia segurança e UX
 * 
 * @param userId - ID único do usuário
 * @param role - Role do usuário (admin, engenheiro, etc)
 * @param deviceId - ID do dispositivo associado (opcional)
 * @returns Token JWT assinado
 */
function generateJwtToken(userId: string, role: string, deviceId?: number): string {
  const payload = {
    userId,
    role,
    deviceId,
  };

  return jwt.sign(payload, JWT_SECRET!, {
    algorithm: 'HS256', // Algoritmo explícito - previne algorithm confusion
    expiresIn: '24h', // Balanceamento entre segurança e UX
    issuer: 'thermoflow-api', // Valida origem do token
    audience: 'thermoflow-client', // Valida destinatário do token
  });
}

/**
 * Autentica um usuário e retorna token JWT
 * 
 * Implementa prevenção de timing attacks:
 * - Sempre executa bcrypt.compare, mesmo para usuários inexistentes
 * - Usa hash dummy válido para manter tempo de execução consistente
 * - Previne que atacantes descubram emails válidos medindo tempo de resposta
 * 
 * @param credentials - Email e senha do usuário
 * @returns Token JWT e dados do usuário
 * @throws {AuthenticationError} Se credenciais forem inválidas
 */
export async function authenticateUser(credentials: UserCredentials): Promise<LoginResult> {
  const { email, password } = credentials;

  // Buscar usuário no banco
  const user = await findUserByEmail(email);
  
  /**
   * Prevenção de Timing Attack
   * 
   * Sempre executamos bcrypt.compare, mesmo se o usuário não existir.
   * Isso mantém o tempo de resposta consistente, impedindo que atacantes
   * descubram quais emails estão cadastrados medindo o tempo de resposta.
   * 
   * O hash dummy é um hash bcrypt válido que leva tempo similar ao hash real.
   */
  const dummyHash = '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYqJQH5qK6e';
  
  // Sempre executar bcrypt.compare para manter timing consistente
  const hashToCompare = user ? user.password_hash : dummyHash;
  let isPasswordValid = await bcrypt.compare(password, hashToCompare);
  
  // Se usuário não existe, descartar resultado do dummy hash
  if (!user) {
    isPasswordValid = false;
  }
  
  // Verificar se usuário existe E senha está correta
  if (!user || !isPasswordValid) {
    if (!user) {
      logWarn('Tentativa de login com email inexistente', {
        email: maskSensitiveData(email, 3),
      });
    } else {
      logWarn('Tentativa de login com senha incorreta', {
        userId: user.id,
        email: maskSensitiveData(email, 3),
      });
    }
    throw new AuthenticationError('Credenciais inválidas');
  }

  // Normalizar role do banco para o formato esperado pelo sistema
  const normalizedRole = normalizeRole(user.role);

  // Gerar token JWT com role normalizado
  const token = generateJwtToken(user.id, normalizedRole, user.can_access_device_id);

  logInfo('Login bem-sucedido', {
    userId: user.id,
    email: maskSensitiveData(email, 3),
    role: user.role,
    normalizedRole: normalizedRole,
  });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: normalizedRole, // Retornar role normalizado
    },
  };
}

/**
 * Registra um novo usuário no sistema
 * 
 * Processo de registro:
 * 1. Verifica se email já está cadastrado (previne duplicatas)
 * 2. Valida e cria usuário com senha hasheada
 * 3. Retorna dados do usuário criado (sem senha)
 * 
 * @param userData - Dados do novo usuário (email, senha, nome, role)
 * @returns Dados do usuário criado
 * @throws {ConflictError} Se email já estiver cadastrado
 * @throws {ValidationError} Se senha não atender critérios de força
 */
export async function registerUser(userData: UserRegistrationData): Promise<AuthenticatedUser> {
  // Verificar se email já existe antes de processar
  const emailExists = await checkEmailExists(userData.email);
  
  if (emailExists) {
    throw new ConflictError('Email já cadastrado');
  }

  // Criar usuário (validação e hash de senha feitos internamente)
  const newUser = await createUser(userData);
  
  return newUser;
}

