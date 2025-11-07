import { Request, Response } from 'express';
import pool from '../config/supabaseClient';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'default_secret';

export const login = async (req: Request, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { email, password } = req.body;

    console.log('🔐 Tentativa de login:', email);

    if (!email || !password) {
      res.status(400).json({ error: 'Email e senha são obrigatórios' });
      return;
    }

    // Buscar usuário por email
    const userResult = await client.query(
      'SELECT id, email, password_hash, full_name, role, can_access_device_id FROM user_profiles WHERE email = $1',
      [email]
    );

    console.log('📊 Usuários encontrados:', userResult.rows.length);

    if (userResult.rows.length === 0) {
      console.log('❌ Usuário não encontrado');
      res.status(401).json({ error: 'Credenciais inválidas' });
      return;
    }

    const user = userResult.rows[0];
    console.log('👤 Usuário encontrado:', user.email, 'Role:', user.role);

    // Verificar senha
    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    console.log('🔑 Senha correta:', passwordMatch);

    if (!passwordMatch) {
      console.log('❌ Senha incorreta');
      res.status(401).json({ error: 'Credenciais inválidas' });
      return;
    }

    // Criar payload JWT
    const payload = {
      userId: user.id,
      role: user.role,
      deviceId: user.can_access_device_id
    };

    // Gerar token JWT
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

    res.status(200).json({ 
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  } finally {
    client.release();
  }
};

export const register = async (req: Request, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { email, password, full_name, role } = req.body;

    if (!email || !password || !full_name || !role) {
      res.status(400).json({ error: 'Todos os campos são obrigatórios' });
      return;
    }

    // Verificar se email já existe
    const existingUser = await client.query(
      'SELECT id FROM user_profiles WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      res.status(400).json({ error: 'Email já cadastrado' });
      return;
    }

    // Hash da senha
    const passwordHash = await bcrypt.hash(password, 10);

    // Criar usuário
    const result = await client.query(
      `INSERT INTO user_profiles (id, email, password_hash, full_name, role)
       VALUES (gen_random_uuid(), $1, $2, $3, $4)
       RETURNING id, email, full_name, role`,
      [email, passwordHash, full_name, role]
    );

    const newUser = result.rows[0];

    res.status(201).json({ 
      message: 'Usuário criado com sucesso',
      user: {
        id: newUser.id,
        email: newUser.email,
        full_name: newUser.full_name,
        role: newUser.role
      }
    });
  } catch (error) {
    console.error('Erro no registro:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  } finally {
    client.release();
  }
};
