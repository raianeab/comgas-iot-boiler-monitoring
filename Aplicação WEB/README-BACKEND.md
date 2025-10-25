# Backend IoT - Node.js + TypeScript + Express + Supabase + MQTT

Backend para sistema de monitoramento de dispositivos IoT com autenticação JWT, integração com Supabase (PostgreSQL) e Mosquitto (MQTT).

## Estrutura do Projeto

```
src/
├── config/
│   └── supabaseClient.ts      # Cliente Supabase configurado
├── controllers/
│   ├── authController.ts      # Controladores de autenticação
│   └── deviceController.ts    # Controladores de dispositivos
├── middleware/
│   └── authMiddleware.ts      # Middleware de autenticação JWT
├── routes/
│   ├── authRoutes.ts          # Rotas de autenticação
│   └── apiRoutes.ts           # Rotas da API
├── services/
│   ├── databaseService.ts     # Serviço de banco de dados
│   └── mqttService.ts         # Serviço MQTT
└── server.ts                  # Servidor Express
```

## Configuração

1. **Instalar dependências:**
```bash
npm install
```

2. **Configurar variáveis de ambiente:**
Edite o arquivo `.env` com suas credenciais:
```env
PORT=3000

# PostgreSQL Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=iot_database
DB_USER=postgres
DB_PASSWORD=sua_senha

# MQTT Broker
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_PORT=1883

# JWT
JWT_SECRET=sua_chave_secreta_jwt
```

3. **Criar schema no PostgreSQL:**
Execute o arquivo `schema.sql` no seu banco de dados PostgreSQL.

4. **Compilar TypeScript:**
```bash
npm run build
```

## Executar

**Modo desenvolvimento:**
```bash
npm run dev
```

**Modo produção:**
```bash
npm run build
npm start
```

## Endpoints da API

### Autenticação

**POST /auth/login**
```json
{
  "email": "usuario@exemplo.com",
  "password": "senha123"
}
```

**POST /auth/register**
```json
{
  "email": "usuario@exemplo.com",
  "password": "senha123",
  "full_name": "Nome Completo",
  "role": "operator"
}
```

### Dispositivos (Requer autenticação)

**GET /api/devices**
- Lista todos os dispositivos (admin) ou dispositivo específico (operator/viewer)

**GET /api/devices/data?deviceId=1**
- Obtém dados de telemetria dos sensores

**GET /api/devices/:deviceId/config**
- Obtém configuração do dispositivo

**PUT /api/devices/:deviceId/config**
```json
{
  "efficiency": 0.85,
  "calorific_value": 10.0,
  "reading_interval_sec": 60,
  "sending_interval_sec": 300
}
```

**POST /api/devices/:deviceId/ota**
- Inicia atualização OTA (apenas admin)

## Autenticação

Todas as rotas `/api/*` requerem token JWT no header:
```
Authorization: Bearer <token>
```

## Roles de Usuário

- **admin**: Acesso total a todos os dispositivos e operações
- **operator**: Pode visualizar e configurar dispositivos atribuídos
- **viewer**: Apenas visualização de dados

## MQTT

O serviço MQTT escuta automaticamente no tópico:
```
comgas/prototype/+/telemetry
```

Formato esperado do payload:
```json
{
  "temperature_ida": 75.5,
  "temperature_retorno": 65.2,
  "flow_rate_lpm": 12.5,
  "calculated_kwh": 2.34
}
```

## Tecnologias

- Node.js + TypeScript
- Express.js
- Supabase (PostgreSQL)
- MQTT (Mosquitto)
- JWT para autenticação
- bcrypt para hash de senhas
