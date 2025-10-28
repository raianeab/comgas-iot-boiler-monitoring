# 🎯 CONTROLE DE ESTADO DE ALARMES

## Implementação: Sistema Inteligente de Gerenciamento de Alarmes

Sistema que evita duplicatas, permite reenvio periódico e detecta resolução automática.

---

## Problema Resolvido

### ❌ Antes (Sem Controle de Estado)

```
Telemetria 1: temp = 90°C → Alarme criado ✅
Telemetria 2: temp = 91°C → Alarme criado ✅ (DUPLICATA!)
Telemetria 3: temp = 92°C → Alarme criado ✅ (DUPLICATA!)
Telemetria 4: temp = 70°C → Nada acontece (não detecta resolução)
```

**Problemas:**
- ❌ Múltiplos alarmes para a mesma ocorrência
- ❌ Spam de notificações
- ❌ Não detecta quando problema é resolvido
- ❌ Difícil rastrear duração do problema

### ✅ Depois (Com Controle de Estado)

```
Telemetria 1: temp = 90°C → 🆕 NOVO alarme criado
Telemetria 2: temp = 91°C → ⏳ Alarme ativo (aguardando intervalo)
Telemetria 3: temp = 92°C → ⏳ Alarme ativo (aguardando intervalo)
...
Telemetria 10: temp = 91°C → 🔄 REENVIO (após 5 minutos)
...
Telemetria 20: temp = 70°C → ✅ RESOLVIDO (condição normalizada)
```

**Benefícios:**
- ✅ Um alerta por ocorrência
- ✅ Reenvio periódico se problema persiste
- ✅ Detecta resolução automática
- ✅ Rastreia duração e contagem

---

## Arquitetura

### Tabela: alert_state

```sql
CREATE TABLE alert_state (
  id SERIAL PRIMARY KEY,
  device_id INTEGER NOT NULL,
  rule_id INTEGER NOT NULL,
  metric VARCHAR(50) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  first_triggered_at TIMESTAMPTZ NOT NULL,
  last_alerted_at TIMESTAMPTZ NOT NULL,
  alert_count INTEGER DEFAULT 1,
  last_value REAL,
  resolved_at TIMESTAMPTZ,
  UNIQUE(device_id, rule_id)
);
```

**Campos:**
- `is_active`: TRUE = alarme ativo, FALSE = resolvido
- `first_triggered_at`: Quando foi detectado pela primeira vez
- `last_alerted_at`: Última vez que o alerta foi enviado
- `alert_count`: Quantas vezes foi reenviado
- `last_value`: Último valor que causou o alarme
- `resolved_at`: Quando a condição foi normalizada

---

## Máquina de Estados

```
┌─────────────┐
│   NORMAL    │ ← Estado inicial
└──────┬──────┘
       │ Condição detectada
       ▼
┌─────────────┐
│ ALERTA NOVO │ → Cria alerta + Ativa estado
└──────┬──────┘
       │ Condição persiste
       ▼
┌─────────────┐
│   ATIVO     │ → Aguarda intervalo
└──────┬──────┘
       │ Após 5 minutos
       ▼
┌─────────────┐
│   REENVIO   │ → Cria novo alerta + Incrementa contador
└──────┬──────┘
       │ Condição normalizada
       ▼
┌─────────────┐
│  RESOLVIDO  │ → Marca como resolvido
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   NORMAL    │ ← Volta ao estado inicial
└─────────────┘
```

---

## Fluxo Detalhado

### Cenário 1: Primeiro Alerta

```
1. Telemetria: temp_ida = 90°C
2. Avalia regra: "Temperatura Alta" (> 85°C)
3. Condição: 90 > 85 = TRUE ✅
4. Busca estado: Não existe
5. Ação: CRIAR NOVO ALARME
   - INSERT INTO alert_state (is_active=TRUE, first_triggered_at=NOW())
   - INSERT INTO alerts (message="Temperatura Alta: 90°C")
   - Log: 🆕 [NOVO] Alarme detectado: Temperatura Alta
```

### Cenário 2: Condição Persiste (< 5 minutos)

```
1. Telemetria: temp_ida = 91°C
2. Avalia regra: "Temperatura Alta" (> 85°C)
3. Condição: 91 > 85 = TRUE ✅
4. Busca estado: Existe e is_active=TRUE
5. Verifica intervalo: last_alerted_at = 2 minutos atrás
6. Ação: AGUARDAR
   - Não cria novo alerta
   - Log: ⏳ [ATIVO] Alarme ativo: Temperatura Alta (aguardando reenvio)
```

### Cenário 3: Reenvio Periódico (> 5 minutos)

```
1. Telemetria: temp_ida = 92°C
2. Avalia regra: "Temperatura Alta" (> 85°C)
3. Condição: 92 > 85 = TRUE ✅
4. Busca estado: Existe e is_active=TRUE
5. Verifica intervalo: last_alerted_at = 6 minutos atrás
6. Ação: REENVIAR ALARME
   - UPDATE alert_state SET alert_count=2, last_alerted_at=NOW()
   - INSERT INTO alerts (message="Temperatura Alta: 92°C")
   - Log: 🔄 [REENVIO] Alarme persiste: Temperatura Alta (2x)
```

### Cenário 4: Resolução

```
1. Telemetria: temp_ida = 80°C
2. Avalia regra: "Temperatura Alta" (> 85°C)
3. Condição: 80 > 85 = FALSE ❌
4. Busca estado: Existe e is_active=TRUE
5. Ação: RESOLVER ALARME
   - UPDATE alert_state SET is_active=FALSE, resolved_at=NOW()
   - Log: ✅ [RESOLVIDO] Alarme normalizado: Temperatura Alta
```

---

## Configuração de Intervalos

### Alarmes em Tempo Real (temp, vazão, etc.)

```typescript
// Reenviar após 5 minutos
if (shouldResendAlert(alertState.lastAlertedAt, 5)) {
  await activateAlert(deviceId, rule, value);
  await createAlert(rule, value);
}
```

**Razão:** Condições críticas precisam de atenção rápida

### Alarmes Diários (energia, gás, custo)

```typescript
// Reenviar após 1 hora (60 minutos)
if (shouldResendAlert(alertState.lastAlertedAt, 60)) {
  await activateAlert(deviceId, rule, value);
  await createAlert(rule, value);
}
```

**Razão:** Valores diários mudam lentamente

---

## Logs do Sistema

### Primeiro Alerta

```
📊 Telemetria recebida do dispositivo 550e8400-...
✅ Telemetria processada com sucesso
🆕 [NOVO] Alarme detectado: Temperatura Alta
🚨 Alerta criado: [HIGH] Temperatura Alta - Temperatura de Ida = 90.00°C (limite: > 85 °C)
```

### Alarme Ativo (Aguardando)

```
📊 Telemetria recebida do dispositivo 550e8400-...
✅ Telemetria processada com sucesso
⏳ [ATIVO] Alarme ativo: Temperatura Alta (aguardando reenvio)
```

### Reenvio

```
📊 Telemetria recebida do dispositivo 550e8400-...
✅ Telemetria processada com sucesso
🔄 [REENVIO] Alarme persiste: Temperatura Alta (2x)
🚨 Alerta criado: [HIGH] Temperatura Alta - Temperatura de Ida = 92.00°C (limite: > 85 °C)
```

### Resolução

```
📊 Telemetria recebida do dispositivo 550e8400-...
✅ Telemetria processada com sucesso
✅ [RESOLVIDO] Alarme normalizado: Temperatura Alta
```

---

## Queries Úteis

### Ver Alarmes Ativos

```sql
SELECT 
  ar.name as regra,
  ast.metric,
  ast.first_triggered_at as inicio,
  ast.last_alerted_at as ultimo_alerta,
  ast.alert_count as vezes_enviado,
  ast.last_value as ultimo_valor,
  EXTRACT(EPOCH FROM (NOW() - ast.first_triggered_at))/60 as duracao_minutos
FROM alert_state ast
JOIN alert_rules ar ON ar.id = ast.rule_id
WHERE ast.is_active = TRUE
ORDER BY ast.first_triggered_at DESC;
```

### Ver Histórico de Resolução

```sql
SELECT 
  ar.name as regra,
  ast.first_triggered_at as inicio,
  ast.resolved_at as fim,
  ast.alert_count as vezes_enviado,
  EXTRACT(EPOCH FROM (ast.resolved_at - ast.first_triggered_at))/60 as duracao_minutos
FROM alert_state ast
JOIN alert_rules ar ON ar.id = ast.rule_id
WHERE ast.is_active = FALSE
ORDER BY ast.resolved_at DESC
LIMIT 10;
```

### Estatísticas de Alarmes

```sql
SELECT 
  ar.name as regra,
  COUNT(*) as total_ocorrencias,
  AVG(ast.alert_count) as media_reenvios,
  AVG(EXTRACT(EPOCH FROM (COALESCE(ast.resolved_at, NOW()) - ast.first_triggered_at))/60) as duracao_media_minutos
FROM alert_state ast
JOIN alert_rules ar ON ar.id = ast.rule_id
GROUP BY ar.name
ORDER BY total_ocorrencias DESC;
```

---

## Exemplo Completo

### Timeline de um Alarme

```
00:00 - Temperatura = 90°C
        🆕 [NOVO] Alarme criado
        Estado: is_active=TRUE, alert_count=1

00:01 - Temperatura = 91°C
        ⏳ [ATIVO] Aguardando (1 min desde último alerta)

00:02 - Temperatura = 92°C
        ⏳ [ATIVO] Aguardando (2 min desde último alerta)

00:05 - Temperatura = 93°C
        🔄 [REENVIO] Alarme reenviado
        Estado: is_active=TRUE, alert_count=2

00:08 - Temperatura = 91°C
        ⏳ [ATIVO] Aguardando (3 min desde último alerta)

00:10 - Temperatura = 94°C
        🔄 [REENVIO] Alarme reenviado
        Estado: is_active=TRUE, alert_count=3

00:12 - Temperatura = 80°C
        ✅ [RESOLVIDO] Condição normalizada
        Estado: is_active=FALSE, resolved_at=NOW()

Resumo:
- Duração total: 12 minutos
- Alertas enviados: 3 vezes
- Valor máximo: 94°C
```

---

## Benefícios do Sistema

### 1. Evita Spam

**Antes:**
```
10 telemetrias com temp > 85°C = 10 alarmes
```

**Depois:**
```
10 telemetrias com temp > 85°C = 1 alarme inicial + reenvios a cada 5 min
```

### 2. Persistência Inteligente

Se o problema não é resolvido, o sistema continua alertando periodicamente.

### 3. Detecção de Resolução

Quando a condição normaliza, o sistema automaticamente marca como resolvido.

### 4. Rastreabilidade

- Quando começou
- Quantas vezes alertou
- Quanto tempo durou
- Quando foi resolvido

### 5. Análise de Padrões

- Quais alarmes são mais frequentes
- Quanto tempo levam para resolver
- Horários mais comuns
- Tendências

---

## Configuração Recomendada

### Alarmes Críticos (Temperatura, Vazão)

- **Intervalo de reenvio:** 5 minutos
- **Razão:** Requer atenção imediata

### Alarmes de Atenção (Delta T, Retorno)

- **Intervalo de reenvio:** 15 minutos
- **Razão:** Importante mas não crítico

### Alarmes Diários (Consumo, Custo)

- **Intervalo de reenvio:** 1 hora
- **Razão:** Valores mudam lentamente

---

## Migração

### Executar SQL

```bash
psql -h SEU_HOST -U SEU_USER -d SEU_DB -f migrations/create_alert_state.sql
```

### Recompilar Backend

```bash
cd "Aplicação WEB/backend"
npm run build
```

### Reiniciar Backend

```bash
npm run dev
```

---

## Conclusão

✅ **Sistema inteligente de controle de estado implementado!**

**Características:**
- Evita duplicatas
- Reenvio periódico configurável
- Detecção automática de resolução
- Rastreamento completo
- Análise de padrões

O sistema agora gerencia alarmes de forma profissional, similar a plataformas enterprise de monitoramento! 🎯
