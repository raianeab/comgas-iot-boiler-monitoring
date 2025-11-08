import { Router } from 'express';
import { login, register, validateLogin, validateRegister } from '../controllers/authController';
import { authLimiter } from '../middleware/rateLimitMiddleware';

const router = Router();

// POST /auth/login - Autenticar usuário (com rate limiting estrito)
router.post('/login', authLimiter, validateLogin, login);

// POST /auth/register - Registrar novo usuário (com rate limiting estrito)
router.post('/register', authLimiter, validateRegister, register);

export default router;
