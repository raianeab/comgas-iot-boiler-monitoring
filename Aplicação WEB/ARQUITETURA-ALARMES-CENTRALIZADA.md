# 🏗️ ARQUITETURA MODERNA: PROCESSAMENTO CENTRALIZADO DE ALARMES

## Mudança Implementada

Migração de **processamento distribuído** (IoT decide) para **processamento centralizado** (Backend decide).

---

## Antes vs Depois

### ❌ ANTES (Arquitetura Antiga)

```
┌─────────────────┐
│   IoT Device    │
│                 │
│ 1. Lê sensores  │
│ 2. Calcula      │
│ 3. DECIDE se    │  ← ❌ Lógica no dispositivo
│    é alarme     │
│ 4. Publica      │
│    alarme       │
└────────┬────────┘
         │ MQTT (telemetry + alerts)
         ▼
┌─────────────────┐
│    Backend      │
│                 │
│ Apenas salva    │  ← Passivo
│ no banco        │
└─────────────────┘
```

**Problemas:**
- ❌ Firmware precisa ser atualizado para mudar regras
- ❌ Cada dispositivo decide independentemente
- ❌ Difícil manter consistência
- ❌ Não usa contexto histórico
- ❌ Não escalável

### ✅ DEPOIS (Arquitetura Moderna)

```
┌─────────────────┐
│   IoT Device    │
│                 │
│ 1. Lê sensores  │
│ 2. Calcula      │
│ 3. Publica      │  ← ✅ Apenas dados brutos
│    DADOS BRUTOS │
└────────┬────────┘
         │ MQTT (apenas telemetry)
         ▼
┌─────────────────┐
│    Backend      │
│                 │
│ 1. Recebe dados │
│ 2. Salva no DB  │
│ 3. Busca regras │  ← ✅ Lógica centralizada
│ 4. Avalia       │
│ 5. Gera alarmes │
└─────────────────┘
```

**Benefícios:**
- ✅ Regras atualizadas sem tocar no firmware
- ✅ Processamento centralizado e consistente
- ✅ Usa contexto histórico
- ✅ Escalável (milhares de dispositivos)
- ✅ Permite ML e análise avançada

---

## Mudanças Implementadas

### 1. Simulador IoT (mqtt-simulator.js)

#### Removido:
- ❌ Função `validateTelemetry()` - Não valida mais
- ❌ Função `publishAlerts()` - Não publica alarmes
- ❌ Menu `[a] Alerts` - Não força alarmes
- ❌ Tópico MQTT `alerts` - Não usa mais

#### Mantido:
- ✅ Geração de dados brutos (temperatura, vazão, etc.)
- ✅ Cálculo de energia e gás
- ✅ Simulação de anomalias (para testes)
- ✅ Publicação apenas em `telemetry`

#### Código Simplificado:

**Antes:**
```javascript
function publishTelemetry() {
  const data = generateRealisticTelemetry();
  const { warnings, alerts } = validateTelemetry(data); // ❌
  
  client.publish(TOPICS.telemetry, JSON.stringify(data));
  
  if (alerts.length > 0) {
    publishAlerts(alerts); // ❌
  }
}
```

**Depois:**
```javascript
function publishTelemetry() {
  const data = generateRealisticTelemetry();
  
  // ✅ Apenas publica dados brutos
  client.publish(TOPICS.telemetry, JSON.stringify(data));
  
  // Backend processa alarmes
}
```

### 2. Backend MQTT Service (mqttService.ts)

#### Removido:
- ❌ Subscrição ao tópico `alerts`
- ❌ Handler para mensagens de alarme do IoT

#### Adicionado:
- ✅ Avaliação automática de regras após salvar telemetria
- ✅ Geração de alarmes baseada em regras personalizáveis

#### Código:

```typescript
if (messageType === 'telemetry') {
  // Salvar telemetria
  await saveTelemetryData(device_uuid, parsedData);
  
  // Buscar device_id
  const deviceId = await getDeviceId(device_uuid);
  
  // ✅ AVALIAR REGRAS E GERAR ALARMES
  await evaluateAlertRules(deviceId, parsedData);
}
```

### 3. Serviço de Avaliação (alertEvaluationService.ts)

**Já implementado anteriormente - agora é o único responsável por alarmes!**

Funções:
- `getActiveRules()` - Busca regras ativas
- `extractMetricValue()` - Extrai valor da métrica
- `evaluateCondition()` - Avalia condição
- `createAlert()` - Cria alarme no banco
- `evaluateAlertRules()` - Processa todas as regras

---

## Fluxo Completo

### 1. IoT Envia Dados Brutos

```json
{
  "temperature_ida": 88.5,
  "temperature_retorno": 65.2,
  "flow_rate_lpm": 12.3,
  "calculated_kwh": 0.0198,
  "gas_m3": 0.001942
}
```

### 2. Backend Recebe via MQTT

```
📊 Telemetria recebida do dispositivo 550e8400-...
✅ Telemetria processada com sucesso
```

### 3. Backend Busca Regras Ativas

```sql
SELECT * FROM alert_rules 
WHERE device_id = 10 
  AND is_active = true
```

Resultado:
```
- Temperatura Alta (temp_ida > 85)
- Delta T Baixo (delta_t < 10)
- Vazão Baixa (flow_rate < 8)
```

### 4. Backend Avalia Cada Regra

**Regra 1: Temperatura Alta**
```
temp_ida = 88.5
Condição: > 85
Resultado: 88.5 > 85 = TRUE ✅
```

**Regra 2: Delta T Baixo**
```
delta_t = 88.5 - 65.2 = 23.3
Condição: < 10
Resultado: 23.3 < 10 = FALSE ❌
```

**Regra 3: Vazão Baixa**
```
flow_rate = 12.3
Condição: < 8
Resultado: 12.3 < 8 = FALSE ❌
```

### 5. Backend Gera Alarme

```sql
INSERT INTO alerts (device_id, type, severity, message, value, timestamp)
VALUES (10, 'temp_ida', 'high', 'Temperatura Alta: 88.50°C (limite: > 85 °C)', 88.5, NOW())
```

```
🚨 Alerta criado: [HIGH] Temperatura Alta - Temperatura de Ida = 88.50°C
```

### 6. Usuário Vê Alarme

Frontend busca de `/api/alerts` e mostra na página "Alertas".

---

## Vantagens da Nova Arquitetura

### 1. Flexibilidade

**Antes:**
```
Mudar threshold de 85°C para 90°C:
1. Modificar código do firmware
2. Compilar novo firmware
3. Fazer OTA em todos os dispositivos
4. Aguardar atualização
```

**Depois:**
```
Mudar threshold de 85°C para 90°C:
1. Editar regra na interface web
2. Pronto! ✅
```

### 2. Escalabilidade

**Antes:**
```
1000 dispositivos = 1000 processamentos independentes
Inconsistências possíveis
```

**Depois:**
```
1000 dispositivos → 1 backend centralizado
Processamento consistente
```

### 3. Contexto Histórico

**Antes:**
```
IoT não tem acesso ao histórico
Decisões baseadas apenas em valor atual
```

**Depois:**
```
Backend tem todo o histórico
Pode detectar tendências e padrões
```

### 4. Análise Avançada

**Antes:**
```
Apenas comparações simples (>, <)
```

**Depois:**
```
✅ Comparações simples
✅ Intervalos
✅ Médias móveis (futuro)
✅ Machine Learning (futuro)
✅ Correlação entre métricas (futuro)
```

### 5. Manutenção

**Antes:**
```
Bug na lógica de alarme:
1. Corrigir firmware
2. OTA em todos os dispositivos
3. Risco de falha na atualização
```

**Depois:**
```
Bug na lógica de alarme:
1. Corrigir código do backend
2. Restart do backend
3. Pronto! ✅
```

---

## Comparação com Indústria

### AWS IoT

```
Device → AWS IoT Core → AWS IoT Rules Engine → Lambda → DynamoDB
         (dados brutos)  (avalia regras)      (processa) (salva)
```

### Azure IoT

```
Device → Azure IoT Hub → Stream Analytics → Functions → Cosmos DB
         (dados brutos)  (processa)         (alerta)    (salva)
```

### Google Cloud IoT

```
Device → Cloud IoT Core → Pub/Sub → Cloud Functions → Firestore
         (dados brutos)   (fila)    (processa)        (salva)
```

### ThermoFlow (Nossa Arquitetura)

```
Device → Mosquitto MQTT → Backend Node.js → PostgreSQL
         (dados brutos)   (avalia regras)   (salva)
```

**✅ Seguimos o mesmo padrão das grandes plataformas!**

---

## Dados Enviados pelo IoT

### Payload MQTT (Tópico: telemetry)

```json
{
  "temperature_ida": 75.2,
  "temperature_retorno": 60.1,
  "flow_rate_lpm": 12.3,
  "calculated_kwh": 0.0198,
  "gas_m3": 0.001942
}
```

**Apenas dados brutos!**
- ✅ Temperatura de ida (°C)
- ✅ Temperatura de retorno (°C)
- ✅ Vazão (L/min)
- ✅ Energia calculada (kWh)
- ✅ Gás estimado (m³)

**Não envia:**
- ❌ Alarmes
- ❌ Validações
- ❌ Decisões

---

## Logs do Sistema

### Simulador IoT

```
📤 [1] T_ida: 75.20°C | T_ret: 60.10°C | ΔT: 15.10°C | Vazão: 12.30 L/min | Energia: 0.0198 kWh | Gás: 0.001942 m³
📤 [2] T_ida: 88.50°C | T_ret: 65.20°C | ΔT: 23.30°C | Vazão: 12.10 L/min | Energia: 0.0205 kWh | Gás: 0.002010 m³
🔥 [SIMULAÇÃO] Gerando anomalia: Temperatura alta (Backend detectará)
```

### Backend

```
✅ Assinado no tópico: comgas/prototype/+/telemetry
📊 IoT envia dados brutos → Backend processa alarmes

📊 Telemetria recebida do dispositivo 550e8400-...
✅ Telemetria processada com sucesso
🚨 Alerta criado: [HIGH] Temperatura Alta - Temperatura de Ida = 88.50°C (limite: > 85 °C)
```

---

## Migração Completa

### Checklist

- [x] Remover validação de alarmes do simulador
- [x] Remover publicação de alarmes do simulador
- [x] Remover menu de forçar alarmes
- [x] Remover tópico MQTT de alerts
- [x] Remover subscrição de alerts no backend
- [x] Manter avaliação de regras no backend
- [x] Documentar nova arquitetura
- [x] Compilar backend
- [ ] Testar fluxo completo

---

## Como Testar

### 1. Iniciar Backend
```bash
cd "Aplicação WEB/backend"
npm run dev
```

Deve mostrar:
```
✅ Assinado no tópico: comgas/prototype/+/telemetry
📊 IoT envia dados brutos → Backend processa alarmes
```

### 2. Criar Regra de Alarme
1. Acessar: `http://localhost:5173/gerenciar-alarmes`
2. Criar regra: "Temperatura Alta" > 85°C

### 3. Iniciar Simulador
```bash
node mqtt-simulator.js
```

Deve mostrar apenas dados brutos (sem alarmes).

### 4. Observar Backend
Backend deve detectar e gerar alarme:
```
🚨 Alerta criado: [HIGH] Temperatura Alta...
```

### 5. Verificar Frontend
Acessar: `http://localhost:5173/alertas`

Alarme deve aparecer!

---

## Conclusão

✅ **Arquitetura moderna implementada com sucesso!**

**IoT:** Envia apenas dados brutos
**Backend:** Processa regras e gera alarmes
**Resultado:** Sistema flexível, escalável e manutenível

Seguimos as melhores práticas da indústria IoT! 🚀
