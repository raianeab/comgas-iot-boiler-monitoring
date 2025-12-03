# 🎯 Guia de Melhorias - Diagrama de Arquitetura Web

## 📊 Status Atual: 6,5-8,0 → Meta: 9,0-10,0

---

## 🔧 Melhorias Necessárias (Instruções Visuais)

### 1️⃣ SETA: Broker MQTT → Backend (lado esquerdo superior)

**Localização:** Entre o box "Broker MQTT" e o box laranja "API/Servidor"

**O que adicionar:**
Adicione um **box de texto pequeno** ao lado da seta que desce do Broker para o Backend, contendo:

```
MQTTS (porta 8883)
Tópico: "device/esp32_001/telemetry"
Payload JSON:
{
  "temp_ida": 85.5,
  "temp_ret": 45.2,
  "vazao": 12.3,
  "timestamp": "2025-12-03T10:30:00Z"
}
QoS: 1
```

**Posicionamento:** À esquerda da seta descendente, próximo ao texto "Informação do gateway principal transmitida pelo serviço de comunicação"

---

### 2️⃣ SETA: Backend → PostgreSQL (centro-inferior)

**Localização:** Entre o box branco "Backend" e o box verde "Banco de Dados"

**O que adicionar:**
Crie **dois labels** nas setas bidirecionais:

**Seta para baixo (Backend → PostgreSQL):**
```
SQL INSERT/UPDATE
Porta 5432
Exemplo:
INSERT INTO telemetry 
(device_id, temp_ida, temp_ret, vazao, kwh) 
VALUES (...)
```

**Seta para cima (PostgreSQL → Backend):**
```
SQL SELECT
Exemplo:
SELECT * FROM telemetry 
WHERE device_id = 'esp32_001' 
ORDER BY timestamp DESC 
LIMIT 100
```

**Posicionamento:** 
- Label de INSERT: à esquerda da seta descendente
- Label de SELECT: à direita da seta ascendente

---

### 3️⃣ SETA: Backend → Frontend (centro-direita)

**Localização:** Entre o box branco "Backend" e o box branco "Aplicação Web"

**O que adicionar:**
Adicione um **box retangular** acima da seta "HTTPS/WebSocket", contendo:

```
REST API (HTTPS - porta 443)

Exemplos de Endpoints:
→ GET /api/devices
→ GET /api/telemetry/:deviceId
→ POST /api/auth/login
→ GET /api/alerts
→ GET /api/export/csv

WebSocket:
→ ws://backend/realtime
  (Atualização em tempo real)

Formato: JSON
Autenticação: JWT Bearer Token
```

**Posicionamento:** Acima da linha "HTTPS/WebSocket", centralizado entre Backend e Frontend

---

### 4️⃣ DENTRO DO BOX AZUL (Frontend - inferior direito)

**Localização:** No box azul que atualmente diz "Páginas: - Dashboards Branch..."

**Substituir o texto atual por:**

```
COMPONENTES & TECNOLOGIAS:

Estado/Cache:
• TanStack Query - Cache inteligente e sincronização
• React Context - Estado global

Visualização de Dados:
• Chart.js - Gráficos de linha (temperatura/vazão)
• Recharts - Gráficos responsivos (energia térmica)

Formulários:
• React Hook Form - Gerenciamento de forms
• Zod - Validação de schemas

Comunicação Backend:
• Axios - Requisições REST (GET/POST)
• WebSocket Client - Updates em tempo real

Páginas Principais:
→ /dashboard - Gráficos tempo real
→ /login - Autenticação JWT
→ /devices - Listagem de dispositivos
→ /alerts - Notificações e alarmes
→ /export - Download CSV/Excel
```

**Posicionamento:** Substituir todo o conteúdo do box azul atual

---

### 5️⃣ NOVO BOX: Segurança (canto superior direito)

**Localização:** Criar um **box pequeno roxo/magenta** no canto superior direito do diagrama

**Conteúdo:**

```
🔒 SEGURANÇA

Backend:
• TLS 1.2+ (MQTTS/HTTPS)
• JWT (jsonwebtoken)
• bcrypt (hash senhas)
• CORS configurado

Database:
• RLS (Row Level Security)
• Conexões SSL

Frontend:
• HTTPS only
• HttpOnly cookies
• CSP headers
```

**Posicionamento:** Acima ou ao lado do box "Deploy: Render"

---

### 6️⃣ TABELA DE COMPONENTES (adicionar na documentação)

**Localização:** Logo abaixo do diagrama na documentação (seção 3.3.4)

Crie esta tabela:

```markdown
#### Tabela de Componentes - Aplicação Web

| Componente | Tecnologia | Função | Protocolo | Especificações |
|------------|-----------|--------|-----------|----------------|
| **Broker MQTT** | HiveMQ Cloud / EMQX | Intermediário de mensagens IoT | MQTTS (porta 8883) | QoS 1, TLS 1.2, Retain messages |
| **mqttService.ts** | Node.js + mqtt.js 5.14.1 | Cliente MQTT no backend | MQTTS | Subscribe em tópicos de telemetria |
| **API REST** | Express.js 5.1.0 | Servidor HTTP/API | HTTPS (porta 443) | JSON, JWT auth, CORS |
| **Controllers** | TypeScript | Lógica de rotas | - | authRoutes, deviceRoutes, alertsRoutes, etc. |
| **Middleware** | Express middleware | Autenticação/Validação | - | authMiddleware (JWT), CORS |
| **PostgreSQL** | Supabase (PostgreSQL 15) | Banco de dados relacional | SQL (porta 5432) | TimescaleDB extension, RLS enabled |
| **Frontend** | React 18.3.1 + TypeScript | Interface do usuário | HTTPS | SPA, Vite build, responsivo |
| **TanStack Query** | @tanstack/react-query 5.83.0 | Gerenciamento de estado assíncrono | - | Cache, refetch automático |
| **Chart.js** | chart.js 4.5.1 | Visualização de dados | - | Gráficos de linha, tempo real |
| **Recharts** | recharts 2.15.4 | Gráficos responsivos | - | Área, barra, compostos |
| **Hosting** | Render | Deploy de aplicações | HTTPS | Backend Node.js + Frontend estático |
```

---

## 🎥 Checklist para o Vídeo

Quando gravar o vídeo, certifique-se de explicar:

### 1. Fluxo Completo de Dados (3-4 minutos)
- [ ] "Um ESP32 publica dados no tópico MQTT..."
- [ ] "O mqttService.ts no backend subscreve esse tópico..."
- [ ] "Os dados são processados e salvos no PostgreSQL via INSERT..."
- [ ] "O Frontend faz GET /api/telemetry e recebe JSON..."
- [ ] "TanStack Query faz cache e atualiza automaticamente..."
- [ ] "Chart.js renderiza os gráficos na tela..."

### 2. Protocolos Detalhados (2-3 minutos)
- [ ] MQTTS: porta 8883, QoS 1, formato JSON
- [ ] HTTPS: porta 443, autenticação JWT
- [ ] SQL: porta 5432, queries de exemplo
- [ ] WebSocket: atualizações em tempo real (opcional)

### 3. Segurança (1-2 minutos)
- [ ] TLS em todas as comunicações
- [ ] JWT para autenticação de usuários
- [ ] RLS no PostgreSQL (Row Level Security)
- [ ] bcrypt para senhas

### 4. Tecnologias Específicas (2-3 minutos)
- [ ] Backend: Express.js, mqtt.js, Supabase client
- [ ] Database: PostgreSQL 15, TimescaleDB extension
- [ ] Frontend: React, TanStack Query, Chart.js

---

## ✅ Resultado Esperado

Após implementar essas melhorias:

✅ **Diagrama mostrará:**
- Todas as tecnologias com descrições
- Protocolos de comunicação detalhados
- Exemplos de payloads/mensagens
- Fluxos de dados claros
- Segurança implementada

✅ **Vídeo demonstrará:**
- Explicação detalhada de cada componente
- Fluxo completo de dados (ESP32 → Dashboard)
- Protocolos e portas utilizadas
- Exemplos práticos de mensagens

✅ **Documentação terá:**
- Tabela completa de componentes
- Especificações técnicas
- Diagramas atualizados

---

## 🎯 Nota Estimada Após Melhorias: 9,0 - 10,0

**Motivo:** Cumprimento completo dos critérios de "AVANÇADO":
- ✅ Tecnologias dos microcontroladores (aplicação web - backend/frontend)
- ✅ Broker MQTT e dashboard claramente especificados
- ✅ Ligações entre elementos **detalhadamente explicadas**
- ✅ Protocolos de comunicação com **exemplos de fluxos**
- ✅ Tabela de componentes completa

---

**Boa sorte! 🚀**
