import { Request, Response } from 'express';
import { loginSchema, registerSchema, validateRequest } from '../utils/validationSchemas';
import { asyncHandler, AppError } from '../utils/errors';
import { authenticateUser, registerUser } from '../services/authService';
import { generateCsrfToken } from '../middleware/csrfMiddleware';

/**
 * Controller de Login
 * Valida entrada e chama o serviço de autenticação
 * 🔒 SEGURANÇA: Gera token CSRF após login bem-sucedido
 */
export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  console.log('🔐 Tentativa de login:', email);

  const result = await authenticateUser({ email, password });

  // 🔒 SEGURANÇA: Gerar token CSRF
  const csrfToken = generateCsrfToken();
  
  // Enviar token em cookie httpOnly
  res.cookie('csrf_token', csrfToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 24 * 60 * 60 * 1000, // 24 horas
    path: '/',
  });

  // Retornar dados do usuário + token CSRF
  res.status(200).json({
    ...result,
    csrfToken, // Cliente deve armazenar isso
  });
});

/**
 * Controller de Registro
 * Valida entrada e chama o serviço de registro
 */
export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { email, password, full_name, role } = req.body;

  const newUser = await registerUser({
    email,
    password,
    fullName: full_name,
    role,
  });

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
 * Limpa cookies de autenticação e CSRF
 */
export const logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  // Limpar cookie de autenticação (se estiver usando)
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

// Middlewares de validação para as rotas
export const validateLogin = validateRequest(loginSchema);
export const validateRegister = validateRequest(registerSchema);
