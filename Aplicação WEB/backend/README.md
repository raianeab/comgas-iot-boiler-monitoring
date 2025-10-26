# Backend - Bancada Virtual Comgás

Backend Node.js + TypeScript com Express, PostgreSQL (Supabase) e MQTT.

## 🚀 Início Rápido

```bash
# Instalar dependências
npm install

# Configurar .env com suas credenciais do Supabase

# Executar em desenvolvimento
npm run dev

# Build para produção
npm run build
npm start
```

## 📡 API Endpoints

### Autenticação
- `POST /auth/login` - Login
- `POST /auth/register` - Registro de usuário

### Dispositivos (Requer JWT)
- `GET /api/devices` - Listar dispositivos
- `GET /api/devices/data?deviceId=1` - Dados de telemetria
- `GET /api/devices/:deviceId/config` - Configuração do dispositivo
- `PUT /api/devices/:deviceId/config` - Atualizar configuração
- `POST /api/devices/:deviceId/ota` - Iniciar atualização OTA

## 🔧 Configuração

### 1. Criar banco de dados no Supabase

Execute o arquivo `schema.sql` no SQL Editor do Supabase.

### 2. Configurar variáveis de ambiente

Crie o arquivo `.env`:

```env
PORT=3000

# PostgreSQL (Supabase)
DB_HOST=db.xxxxx.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=sua_senha

# MQTT Broker
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_PORT=1883

# JWT
JWT_SECRET=sua_chave_secreta_aqui
```

### 3. Criar usuários de teste

Execute no Supabase SQL Editor:

```sql
-- Corrigir constraint
ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_role_check;
ALTER TABLE user_profiles ADD CONSTRAINT user_profiles_role_check 
CHECK (role IN ('admin', 'operator', 'viewer', 'engenheiro'));

-- Inserir usuários
INSERT INTO user_profiles (email, password_hash, full_name, role) VALUES
  ('admin@comgas.com', '$2b$10$gk7ImbKwvXUhof5pQ/BQ.eHQLnV5M6jlMmlU/gMggUTqpXAxzm3eO', 'João Silva - Síndico', 'admin'),
  ('engenheiro@comgas.com', '$2b$10$RtxSQlUVmoDSZfUuKCYpOeyFN.Y8YQs7wRk0OPLqV4TsEyrctRQdq', 'Ana Costa - Engenheira', 'engenheiro'),
  ('zelador@comgas.com', '$2b$10$MVaGoZTY/R1vvWQYqewEN.3K4ZW64w7RPJZU/4s08jrq1RarUEXSq', 'Carlos Santos - Zelador', 'operator'),
  ('viewer@comgas.com', '$2b$10$5tlwv7nuj9uFnAEH81SsMOyzZIIZZz8XAqQyFg9o0.ZVu6cFUguU2', 'Maria Oliveira - Visualizador', 'viewer');
```

Senha para todos: `senha123`

## 🛠️ Tecnologias

- Node.js + TypeScript
- Express.js
- PostgreSQL (pg)
- MQTT (mqtt.js)
- JWT (jsonwebtoken)
- bcrypt

## 📁 Estrutura

```
backend/
├── src/
│   ├── config/
│   │   └── supabaseClient.ts    # Configuração PostgreSQL
│   ├── controllers/
│   │   ├── authController.ts    # Login/Register
│   │   └── deviceController.ts  # CRUD de dispositivos
│   ├── middleware/
│   │   └── authMiddleware.ts    # Verificação JWT
│   ├── routes/
│   │   ├── authRoutes.ts        # Rotas de autenticação
│   │   └── apiRoutes.ts         # Rotas da API
│   ├── services/
│   │   ├── databaseService.ts   # Serviço de banco
│   │   └── mqttService.ts       # Cliente MQTT
│   └── server.ts                # Servidor Express
├── .env
├── schema.sql
├── package.json
└── tsconfig.json
```

## 🔐 Autenticação

Todas as rotas `/api/*` requerem token JWT no header:

```
Authorization: Bearer <token>
```

## 📊 MQTT

O serviço MQTT escuta automaticamente no tópico:

```
comgas/prototype/+/telemetry
```

Formato do payload:
```json
{
  "temperature_ida": 75.5,
  "temperature_retorno": 65.2,
  "flow_rate_lpm": 12.5,
  "calculated_kwh": 2.34
}
```

## 🐛 Troubleshooting

### Backend não conecta no Supabase

1. Verifique as credenciais no `.env`
2. No Supabase: Settings > Database > Connection pooling
3. Adicione seu IP ou use `0.0.0.0/0`

### Erro: "violates check constraint"

Execute:
```sql
ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_role_check;
ALTER TABLE user_profiles ADD CONSTRAINT user_profiles_role_check 
CHECK (role IN ('admin', 'operator', 'viewer', 'engenheiro'));
```

### Testar API

```bash
# Health check
curl http://localhost:3000

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@comgas.com","password":"senha123"}'
```
