/**
 * Rotas de Autenticação
 * 
 * Define endpoints públicos de autenticação (login e registro).
 * Essas rotas não requerem autenticação prévia, mas têm rate limiting
 * estrito para prevenir ataques de força bruta.
 * 
 * Ordem dos middlewares:
 * 1. authLimiter - Previne brute force (5 tentativas/15min)
 * 2. validateLogin/validateRegister - Valida formato dos dados
 * 3. Controller - Processa autenticação
 */

import { Router } from 'express';
import { login, register, validateLogin, validateRegister } from '../controllers/authController';
import { authLimiter } from '../middleware/rateLimitMiddleware';

const router = Router();

/**
 * POST /auth/login
 * 
 * Autentica usuário e retorna token JWT.
 * Rate limiting estrito previne ataques de força bruta.
 */
router.post('/login', authLimiter, validateLogin, login);

/**
 * POST /auth/register
 * 
 * Registra novo usuário no sistema.
 * Rate limiting previne criação massiva de contas.
 */
router.post('/register', authLimiter, validateRegister, register);

export default router;
