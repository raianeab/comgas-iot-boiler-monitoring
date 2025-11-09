/**
 * Serviço de Autenticação
 * Contém toda a lógica de negócio relacionada a autenticação
 * Segue o princípio SRP - Single Responsibility Principle
 */

import pool from '../config/supabaseClient';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AuthenticationError, ConflictError, NotFoundError, ValidationError } from '../utils/errors';
import { validatePasswordStrength, maskSensitiveData } from '../utils/encryption';
import { logInfo, logWarn } from '../utils/logger';

const JWT_SECRET = process.env.JWT_SECRET as string;
const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12'); // Aumentado de 10 para 12

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET não está definida no arquivo .env');
}

// Validar tamanho mínimo do JWT_SECRET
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
 */
async function createUser(userData: UserRegistrationData): Promise<AuthenticatedUser> {
  const client = await pool.connect();
  try {
    // Validar força da senha
    const passwordValidation = validatePasswordStrength(userData.password);
    if (!passwordValidation.isValid) {
      throw new ValidationError(
        `Senha fraca: ${passwordValidation.errors.join(', ')}`
      );
    }

    // Hash da senha com bcrypt (rounds aumentado para 12)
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
 */
function generateJwtToken(userId: string, role: string, deviceId?: number): string {
  const payload = {
    userId,
    role,
    deviceId,
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

/**
 * Autentica um usuário e retorna token JWT
 */
export async function authenticateUser(credentials: UserCredentials): Promise<LoginResult> {
  const { email, password } = credentials;

  // Buscar usuário
  const user = await findUserByEmail(email);
  
  if (!user) {
    // Log de tentativa de login com email inexistente
    logWarn('Tentativa de login com email inexistente', {
      email: maskSensitiveData(email, 3),
    });
    throw new AuthenticationError('Credenciais inválidas');
  }

  // Verificar senha usando bcrypt (timing-safe)
  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  
  if (!isPasswordValid) {
    // Log de tentativa de login com senha incorreta
    logWarn('Tentativa de login com senha incorreta', {
      userId: user.id,
      email: maskSensitiveData(email, 3),
    });
    throw new AuthenticationError('Credenciais inválidas');
  }

  // Gerar token JWT
  const token = generateJwtToken(user.id, user.role, user.can_access_device_id);

  logInfo('Login bem-sucedido', {
    userId: user.id,
    email: maskSensitiveData(email, 3),
    role: user.role,
  });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
    },
  };
}

/**
 * Registra um novo usuário
 */
export async function registerUser(userData: UserRegistrationData): Promise<AuthenticatedUser> {
  // Verificar se email já existe
  const emailExists = await checkEmailExists(userData.email);
  
  if (emailExists) {
    throw new ConflictError('Email já cadastrado');
  }

  // Criar usuário
  const newUser = await createUser(userData);
  
  return newUser;
}

