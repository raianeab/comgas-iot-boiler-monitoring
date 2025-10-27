# ⏱️ Sistema de Timeout e Monitoramento de Dispositivos

## Visão Geral

Sistema implementado para detectar quando um dispositivo IoT para de enviar dados e atualizar automaticamente o status no Dashboard e na página de Configuração.

## 🎯 Funcionamento

### Timeout Configurado
- **Intervalo de Envio**: 5 segundos
- **Timeout**: 15 segundos (3x o intervalo)
- **Warning**: 10.5 segundos (70% do timeout)

### Estados do Dispositivo

1. **🟢 Online**: Recebendo dados normalmente (< 10.5s)
2. **🟡 Warning**: Comunicação lenta (10.5s - 15s)
3. **🔴 Offline**: Sem comunicação (> 15s)
4. **⚪ Unknown**: Nunca enviou dados

## 📊 Arquitetura

### Backend

**1. Tabela `device_heartbeat`:**
```sql
CREATE TABLE device_heartbeat (
  device_uuid UUID PRIMARY KEY,
  last_seen TIMESTAMPTZ NOT NULL,
  status VARCHAR(20) DEFAULT 'online',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**2. Atualização Automática:**
- Cada vez que uma mensagem MQTT é recebida
- `updateDeviceHeartbeat()` atualiza `last_seen`
- Status é calculado em tempo real

**3. Endpoint `/api/device-status/:device_uuid`:**
```json
{
  "status": "online",
  "last_seen": "2025-10-26T14:30:45.123Z",
  "seconds_since_last_seen": 3.5,
  "timeout_threshold": 15,
  "message": "Dispositivo funcionando normalmente"
}
```

### Frontend

**1. Hook `useDeviceStatus`:**
- Busca status a cada 5 segundos
- Usa React Query para cache

**2. StatusCard Atualizado:**
- Mostra status em tempo real
- Cores diferentes por estado
- Mensagem descritiva

**3. Dashboard:**
- Atualização automática
- Sem necessidade de refresh manual

## 🧪 Como Testar

### Cenário 1: Funcionamento Normal
```bash
# 1. Inicie o simulador
node mqtt-simulator.js

# 2. Digite 's' para iniciar envio

# 3. Observe o Dashboard:
Status: 🟢 Online
Mensagem: "Dispositivo funcionando normalmente"
```

### Cenário 2: Comunicação Lenta
```bash
# 1. No simulador, simule vazamento de memória
Digite: f
Escolha: 6

# 2. Observe o Dashboard:
Status: 🟡 Atenção
Mensagem: "Comunicação lenta (11s desde última mensagem)"
```

### Cenário 3: Dispositivo Offline
```bash
# 1. Pare o simulador (Ctrl+C)

# 2. Aguarde 15 segundos

# 3. Observe o Dashboard:
Status: 🔴 Offline
Mensagem: "Sem comunicação há 18s (timeout: 15s)"
```

### Cenário 4: Perda de Conexão
```bash
# 1. No simulador, simule perda de conexão
Digite: f
Escolha: 1

# 2. Observe o Dashboard:
- Durante 10s: 🔴 Offline
- Após reconexão: 🟢 Online
```

## 📋 Fluxo de Dados

```
┌─────────────────┐
│  Simulador IoT  │
│  (Envia MQTT)   │
└────────┬────────┘
         │ A cada 5s
         ▼
┌─────────────────┐
│  MQTT Broker    │
│  (Mosquitto)    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Backend MQTT   │
│  Service        │
└────────┬────────┘
         │
         │ updateDeviceHeartbeat()
         ▼
┌─────────────────┐
│  PostgreSQL     │
│  device_heartbeat│
└────────┬────────┘
         │
         │ GET /api/device-status/:uuid
         ▼
┌─────────────────┐
│  Frontend       │
│  (React Query)  │
└────────┬────────┘
         │ A cada 5s
         ▼
┌─────────────────┐
│  Dashboard      │
│  StatusCard     │
└─────────────────┘
```

## 🎨 Interface

### Dashboard - StatusCard

**Online:**
```
┌─────────────────────────┐
│ 🟢 Online               │
│ Sistema operando        │
│ normalmente             │
│ Última atualização:     │
│ 14:30:45                │
└─────────────────────────┘
```

**Warning:**
```
┌─────────────────────────┐
│ 🟡 Atenção              │
│ Comunicação lenta       │
│ (11s desde última       │
│ mensagem)               │
│ Última atualização:     │
│ 14:30:34                │
└─────────────────────────┘
```

**Offline:**
```
┌─────────────────────────┐
│ 🔴 Offline              │
│ Sem comunicação há 18s  │
│ (timeout: 15s)          │
│ Última atualização:     │
│ 14:30:27                │
└─────────────────────────┘
```

## ⚙️ Configuração

### Ajustar Timeout

**Backend** (`mqttService.ts`):
```typescript
const DEVICE_TIMEOUT = 15; // segundos
```

**Controller** (`deviceStatusController.ts`):
```typescript
const DEVICE_TIMEOUT = 15; // segundos
```

### Ajustar Intervalo de Verificação

**Frontend** (`Dashboard.tsx`):
```typescript
refetchInterval: 5000, // milissegundos
```

## 🚨 Alertas Automáticos (Futuro)

Pode-se adicionar geração automática de alertas:

```typescript
// Quando dispositivo fica offline
if (status === 'offline') {
  await saveAlert(device_uuid, {
    type: 'device_offline',
    severity: 'high',
    message: `Dispositivo offline há ${secondsSinceLastSeen}s`,
    timestamp: new Date().toISOString()
  });
}
```

## 📊 Métricas

O sistema rastreia:
- ✅ Última vez que recebeu dados
- ✅ Tempo desde última mensagem
- ✅ Status atual (online/warning/offline)
- ✅ Histórico de uptime

## 🎯 Benefícios

1. **Detecção Rápida**: Identifica problemas em 15s
2. **Proativo**: Warning antes de ficar offline
3. **Automático**: Sem intervenção manual
4. **Visual**: Status claro no Dashboard
5. **Confiável**: Baseado em dados reais

## 🔧 Troubleshooting

### Status sempre "Unknown"
**Causa**: Dispositivo nunca enviou dados
**Solução**: Iniciar o simulador

### Status não atualiza
**Causa**: Frontend não está fazendo polling
**Solução**: Verificar console do navegador

### Status sempre "Offline"
**Causa**: Heartbeat não está sendo atualizado
**Solução**: Verificar logs do backend

## 📝 Arquivos Modificados/Criados

**Backend:**
- `mqttService.ts` - Atualiza heartbeat
- `databaseService.ts` - Função `updateDeviceHeartbeat()`
- `deviceStatusController.ts` - Endpoint de status
- `deviceStatusRoutes.ts` - Rotas
- `server.ts` - Registro de rotas

**Frontend:**
- `useDeviceStatus.ts` - Hook personalizado
- `StatusCard.tsx` - Suporte a novos status
- `Dashboard.tsx` - Integração com status real

## 🚀 Próximas Melhorias

- [ ] Gráfico de uptime/downtime
- [ ] Histórico de desconexões
- [ ] Alertas automáticos para offline
- [ ] Notificações push
- [ ] Dashboard de múltiplos dispositivos
- [ ] Estatísticas de disponibilidade (SLA)

## ✅ Conclusão

O sistema de timeout está implementado e funcionando. Agora o Dashboard mostra o status real do dispositivo em tempo real, detectando automaticamente quando há problemas de comunicação!
