import { Router } from 'express';
import { login, register } from '../controllers/authController';

const router = Router();

// POST /auth/login - Autenticar usuário
router.post('/login', login);

// POST /auth/register - Registrar novo usuário
router.post('/register', register);

export default router;
