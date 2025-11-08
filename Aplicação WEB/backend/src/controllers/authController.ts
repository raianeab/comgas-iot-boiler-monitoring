import { Request, Response } from 'express';
import { loginSchema, registerSchema, validateRequest } from '../utils/validationSchemas';
import { asyncHandler, AppError } from '../utils/errors';
import { authenticateUser, registerUser } from '../services/authService';

/**
 * Controller de Login
 * Valida entrada e chama o serviço de autenticação
 */
export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  console.log('🔐 Tentativa de login:', email);

  const result = await authenticateUser({ email, password });

  res.status(200).json(result);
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

// Middlewares de validação para as rotas
export const validateLogin = validateRequest(loginSchema);
export const validateRegister = validateRequest(registerSchema);
