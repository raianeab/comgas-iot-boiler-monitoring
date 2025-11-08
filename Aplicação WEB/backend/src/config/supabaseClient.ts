import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'iot_database',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD
};

if (!dbConfig.password) {
  throw new Error('DB_PASSWORD deve estar definida no arquivo .env');
}

// Pool de conexões PostgreSQL
const pool = new Pool(dbConfig);

pool.on('connect', () => {
  console.log('Conectado ao banco de dados PostgreSQL');
});

pool.on('error', (err) => {
  console.error('Erro inesperado no cliente PostgreSQL:', err);
});

export default pool;
