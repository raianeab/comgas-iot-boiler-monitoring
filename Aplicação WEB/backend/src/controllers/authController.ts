/**
 * Controllers de Autenticação
 * 
 * Gerencia endpoints de login, registro e logout. Implementa medidas de segurança
 * como geração de tokens CSRF e limpeza adequada de cookies.
 */

import { Request, Response } from 'express';
import { loginSchema, registerSchema, validateRequest } from '../utils/validationSchemas';
import { asyncHandler, AppError } from '../utils/errors';
import { authenticateUser, registerUser } from '../services/authService';
import { generateCsrfToken } from '../middleware/csrfMiddleware';

/**
 * Controller de Login
 * 
 * Autentica usuário e retorna token JWT + token CSRF para proteção adicional.
 * O token CSRF é necessário para prevenir ataques Cross-Site Request Forgery
 * em requisições state-changing (POST, PUT, DELETE).
 * 
 * @note A validação de entrada é feita pelo middleware validateLogin
 * @note O token CSRF é enviado tanto em cookie (httpOnly) quanto no body
 *       para implementar Double Submit Cookie Pattern
 */
export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  console.log('🔐 Tentativa de login:', email);

  // Autenticar usuário (valida credenciais e retorna token JWT)
  const result = await authenticateUser({ email, password });

  // Gerar token CSRF para proteção adicional contra CSRF attacks
  // Este token será validado em todas as requisições modificadoras
  const csrfToken = generateCsrfToken();
  
  // Enviar token CSRF em cookie httpOnly (não acessível via JavaScript)
  // Isso previne que scripts maliciosos roubem o token
  res.cookie('csrf_token', csrfToken, {
    httpOnly: true, // Não acessível via document.cookie
    secure: process.env.NODE_ENV === 'production', // Apenas HTTPS em produção
    sameSite: 'strict', // Não envia em requisições cross-site
    maxAge: 24 * 60 * 60 * 1000, // 24 horas - mesmo tempo do JWT
    path: '/',
  });

  // Retornar dados do usuário, token JWT e token CSRF
  // O cliente deve armazenar o CSRF token para enviar em requisições futuras
  res.status(200).json({
    ...result,
    csrfToken, // Cliente armazena em memória ou localStorage
  });
});

/**
 * Controller de Registro
 * 
 * Cria novo usuário no sistema. A senha é hasheada automaticamente pelo serviço
 * usando bcrypt antes de ser armazenada no banco de dados.
 * 
 * @note A validação de entrada é feita pelo middleware validateRegister
 * @note Em produção, o registro pode ser restrito apenas para administradores
 */
export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { email, password, full_name, role } = req.body;

  // Registrar usuário (senha será hasheada pelo serviço)
  const newUser = await registerUser({
    email,
    password,
    fullName: full_name,
    role,
  });

  // Retornar dados do usuário criado (sem senha)
  res.status(201).json({
    message: 'Usuário criado com sucesso',
    user: {
      id: newUser.id,
      email: newUser.email,
      full_name: newUser.fullName,
      role: newUser.role,
    },
  });
});

/**
 * Controller de Logout
 * 
 * Limpa todos os cookies de autenticação e CSRF. É importante limpar os cookies
 * com as mesmas opções usadas para criá-los (httpOnly, secure, sameSite, path).
 * 
 * @note O token JWT não pode ser invalidado no servidor (stateless), mas ao limpar
 *       os cookies, o cliente não poderá mais usá-lo automaticamente
 */
export const logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  // Limpar cookie de autenticação (se estiver usando cookies para JWT)
  // Mesmas opções usadas na criação para garantir limpeza completa
  res.clearCookie('auth_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });
  
  // Limpar cookie CSRF
  res.clearCookie('csrf_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });
  
  res.status(200).json({ message: 'Logout bem-sucedido' });
});

/**
 * Middlewares de validação para as rotas
 * 
 * Esses middlewares validam o body da requisição usando schemas Zod antes
 * de chegar aos controllers, garantindo que os dados estão no formato correto.
 */
export const validateLogin = validateRequest(loginSchema);
export const validateRegister = validateRequest(registerSchema);
