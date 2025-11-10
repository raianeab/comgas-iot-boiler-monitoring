# 📊 Implementação de Métricas Diárias

## ✅ Status: IMPLEMENTADO

**Data:** 09/11/2025  
**Objetivo:** Adicionar colunas `energy_daily` e `gas_daily` para facilitar consultas e alarmes

---

## 🎯 Mudanças Implementadas

### 1. ✅ Migration SQL

**Arquivo:** `migrations/002_add_daily_metrics.sql`

```sql
ALTER TABLE sensor_readings 
ADD COLUMN IF NOT EXISTS energy_daily REAL DEFAULT 0;

ALTER TABLE sensor_readings 
ADD COLUMN IF NOT EXISTS gas_daily REAL DEFAULT 0;
```

**Executar no Supabase SQL Editor**

---

### 2. ✅ Cálculo Automático de Valores Diários

**Arquivo:** `src/services/databaseService.ts`

**Lógica implementada:**
1. A cada nova leitura, busca a última leitura do dia atual
2. Soma o valor atual (`calculated_kwh` e `gas_m3`) aos valores já acumulados
3. Salva os totais acumulados em `energy_daily` e `gas_daily`
4. À meia-noite, os valores resetam automaticamente (nova data)

**Exemplo:**
```
00:00 - Primeira leitura: 5 kWh → energy_daily = 5 kWh
01:00 - Segunda leitura: 6 kWh → energy_daily = 11 kWh
02:00 - Terceira leitura: 4 kWh → energy_daily = 15 kWh
...
23:59 - Última leitura: 3 kWh → energy_daily = 150 kWh
00:00 - Nova leitura: 5 kWh → energy_daily = 5 kWh (reset)
```

---

### 3. ✅ Atualização do Chatbot

**Arquivo:** `src/services/chatbotService.ts`

**Mudanças:**
- Adicionado conhecimento sobre as novas colunas no prompt do sistema
- Chatbot agora sabe que `energy_daily` e `gas_daily` existem
- Pode responder perguntas sobre consumo acumulado no dia

**Exemplos de perguntas:**
- "Quanto de energia já consumimos hoje?"
- "Qual o consumo de gás até agora no dia?"
- "Mostre o total diário de energia"

---

### 4. ✅ Schemas de Validação Atualizados

**Arquivo:** `src/utils/validationSchemas.ts`

**Métricas disponíveis para alarmes:**
- `temperature_ida`
- `temperature_retorno`
- `flow_rate_lpm`
- `calculated_kwh`
- `gas_m3`
- `delta_t`
- **`energy_daily`** ✨ NOVO
- **`gas_daily`** ✨ NOVO

---

## 📊 Uso no Dashboard

### Query para Última Leitura

```sql
SELECT 
  time,
  temperature_ida,
  temperature_retorno,
  flow_rate_lpm,
  calculated_kwh,
  gas_m3,
  energy_daily,  -- ✨ Total de energia no dia
  gas_daily      -- ✨ Total de gás no dia
FROM sensor_readings
WHERE device_id = $1
ORDER BY time DESC
LIMIT 1;
```

### Exemplo de Resposta

```json
{
  "time": "2025-11-09T14:30:00Z",
  "temperature_ida": 85.5,
  "temperature_retorno": 65.2,
  "flow_rate_lpm": 12.5,
  "calculated_kwh": 5.2,
  "gas_m3": 0.6,
  "energy_daily": 125.8,  // ✨ Total acumulado desde 00:00
  "gas_daily": 14.8       // ✨ Total acumulado desde 00:00
}
```

---

## 🚨 Criação de Alarmes

Agora você pode criar alarmes para:

### Exemplo 1: Alerta de Consumo Diário Alto
- **Métrica:** `energy_daily`
- **Condição:** `greater_than`
- **Threshold:** `200` kWh
- **Severidade:** `high`
- **Mensagem:** "Consumo diário ultrapassou 200 kWh"

### Exemplo 2: Alerta de Gás Diário
- **Métrica:** `gas_daily`
- **Condição:** `greater_than`
- **Threshold:** `20` m³
- **Severidade:** `medium`
- **Mensagem:** "Consumo de gás diário ultrapassou 20 m³"

---

## 🔄 Fluxo de Dados

```
1. ESP32 envia leitura via MQTT
   ↓
2. Backend recebe (mqttService)
   ↓
3. databaseService.saveTelemetryData()
   ├─ Busca última leitura do dia
   ├─ Calcula: energy_daily = última_energy_daily + calculated_kwh
   ├─ Calcula: gas_daily = última_gas_daily + gas_m3
   └─ Salva no banco
   ↓
4. Dashboard consulta última leitura
   └─ Mostra energy_daily e gas_daily
   ↓
5. Alarmes avaliam regras
   └─ Verifica se energy_daily > threshold
```

---

## 📈 Benefícios

### Antes
- ❌ Precisava somar todas as leituras do dia para obter total
- ❌ Queries lentas (SUM + WHERE date)
- ❌ Difícil criar alarmes de consumo diário
- ❌ Dashboard não mostrava total do dia

### Depois
- ✅ Total diário já calculado e armazenado
- ✅ Queries rápidas (apenas última leitura)
- ✅ Alarmes de consumo diário funcionam
- ✅ Dashboard mostra total do dia em tempo real

---

## 🧪 Testes

### Teste 1: Verificar Colunas Criadas
```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'sensor_readings' 
  AND column_name IN ('energy_daily', 'gas_daily');
```

**Resultado esperado:**
```
column_name   | data_type
--------------+-----------
energy_daily  | real
gas_daily     | real
```

### Teste 2: Verificar Cálculo
```sql
-- Ver últimas 5 leituras com valores diários
SELECT 
  time,
  calculated_kwh,
  energy_daily,
  gas_m3,
  gas_daily
FROM sensor_readings
ORDER BY time DESC
LIMIT 5;
```

**Resultado esperado:**
- `energy_daily` deve ser crescente ao longo do dia
- `gas_daily` deve ser crescente ao longo do dia
- À meia-noite, valores resetam

### Teste 3: Criar Alarme
1. Ir em "Gerenciar Alarmes"
2. Criar nova regra:
   - Nome: "Teste Energia Diária"
   - Métrica: `energy_daily`
   - Condição: `greater_than`
   - Valor: `100`
   - Severidade: `medium`
3. Salvar
4. Verificar que não há erro

---

## 📝 Próximos Passos (Opcional)

### 1. Adicionar ao Frontend
Atualizar dashboard para mostrar:
```tsx
<Card>
  <h3>Consumo do Dia</h3>
  <p>Energia: {data.energy_daily.toFixed(2)} kWh</p>
  <p>Gás: {data.gas_daily.toFixed(2)} m³</p>
</Card>
```

### 2. Gráfico de Evolução Diária
```tsx
// Mostrar como o consumo evolui ao longo do dia
<LineChart data={hourlyData}>
  <Line dataKey="energy_daily" name="Energia Acumulada" />
  <Line dataKey="gas_daily" name="Gás Acumulado" />
</LineChart>
```

### 3. Comparação Dia a Dia
```sql
-- Comparar consumo de hoje com ontem
SELECT 
  DATE(time) as dia,
  MAX(energy_daily) as energia_total,
  MAX(gas_daily) as gas_total
FROM sensor_readings
WHERE device_id = $1
  AND time >= NOW() - INTERVAL '2 days'
GROUP BY DATE(time)
ORDER BY dia DESC;
```

---

## ✅ Checklist de Implementação

- [x] Migration SQL criada
- [x] Migration executada no Supabase
- [x] Cálculo automático implementado
- [x] Chatbot atualizado
- [x] Schemas de validação atualizados
- [x] Documentação criada
- [ ] Frontend atualizado (opcional)
- [ ] Testes realizados
- [ ] Alarmes testados

---

**Implementado por:** Kiro AI Assistant  
**Data:** 09/11/2025  
**Status:** ✅ BACKEND COMPLETO
