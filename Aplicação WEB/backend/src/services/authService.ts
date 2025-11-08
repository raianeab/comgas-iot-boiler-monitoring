/**
 * Serviço de Autenticação
 * Contém toda a lógica de negócio relacionada a autenticação
 * Segue o princípio SRP - Single Responsibility Principle
 */

import pool from '../config/supabaseClient';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AuthenticationError, ConflictError, NotFoundError } from '../utils/errors';

const JWT_SECRET = process.env.JWT_SECRET as string;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET não está definida no arquivo .env');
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
    const passwordHash = await bcrypt.hash(userData.password, 10);
    
    const result = await client.query(
      `INSERT INTO user_profiles (id, email, password_hash, full_name, role)
       VALUES (gen_random_uuid(), $1, $2, $3, $4)
       RETURNING id, email, full_name, role`,
      [userData.email, passwordHash, userData.fullName, userData.role]
    );

    const newUser = result.rows[0];
    return {
      id: newUser.id,
      email: newUser.email,
      fullName: newUser.full_name, // Mapear snake_case do DB para camelCase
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
    throw new AuthenticationError('Credenciais inválidas');
  }

  // Verificar senha
  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  
  if (!isPasswordValid) {
    throw new AuthenticationError('Credenciais inválidas');
  }

  // Gerar token
  const token = generateJwtToken(user.id, user.role, user.can_access_device_id);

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

