/**
 * Configuração do Cliente PostgreSQL
 * 
 * Cria e gerencia pool de conexões com o banco de dados PostgreSQL.
 * Connection pooling melhora performance reutilizando conexões ao invés
 * de criar nova conexão para cada requisição.
 * 
 * Configuração via variáveis de ambiente:
 * - DB_HOST: Host do banco (padrão: localhost)
 * - DB_PORT: Porta do banco (padrão: 5432)
 * - DB_NAME: Nome do banco (padrão: iot_database)
 * - DB_USER: Usuário do banco (padrão: postgres)
 * - DB_PASSWORD: Senha do banco (obrigatório)
 */

import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Configuração do banco de dados
 * 
 * Valores padrão são fornecidos para desenvolvimento local,
 * mas devem ser sobrescritos via .env em produção.
 */
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number.parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'iot_database',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD
};

// Validação obrigatória da senha - falha rápida se não configurada
if (!dbConfig.password) {
  throw new Error('DB_PASSWORD deve estar definida no arquivo .env');
}

/**
 * Pool de conexões PostgreSQL
 * 
 * O pool gerencia múltiplas conexões automaticamente, melhorando
 * performance e gerenciando recursos de forma eficiente.
 */
const pool = new Pool(dbConfig);

// Event listeners para monitoramento
pool.on('connect', () => {
  console.log('Conectado ao banco de dados PostgreSQL');
});

pool.on('error', (err) => {
  // Erros no pool são críticos - logar imediatamente
  console.error('Erro inesperado no cliente PostgreSQL:', err);
});

export default pool;
