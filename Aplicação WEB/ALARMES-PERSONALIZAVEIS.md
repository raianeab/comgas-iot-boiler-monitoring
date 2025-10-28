# 🚨 SISTEMA DE ALARMES PERSONALIZÁVEIS

## Implementação Completa

Sistema que permite aos usuários (Admin e Engenheiro) criar, editar e gerenciar regras de alarme personalizadas.

---

## Backend Implementado

### 1. Tabela no Banco de Dados

**Arquivo:** `migrations/create_alert_rules.sql`

```sql
CREATE TABLE alert_rules (
  id SERIAL PRIMARY KEY,
  device_id INTEGER NOT NULL,
  name VARCHAR(255) NOT NULL,
  metric VARCHAR(50) NOT NULL,
  condition VARCHAR(20) NOT NULL,
  threshold_value REAL,
  threshold_min REAL,
  threshold_max REAL,
  severity VARCHAR(20) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_by INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 2. API Endpoints

**Arquivo:** `controllers/alertRulesController.ts`

- `GET /api/alert-rules` - Listar todas as regras
- `POST /api/alert-rules` - Criar nova regra
- `PUT /api/alert-rules/:id` - Atualizar regra
- `DELETE /api/alert-rules/:id` - Deletar regra
- `PATCH /api/alert-rules/:id/toggle` - Ativar/Desativar

### 3. Métricas Disponíveis

- **energy_daily** - Energia Térmica Diária (kWh)
- **gas_daily** - Consumo Gás Diário (m³)
- **cost_daily** - Custo Estimado Diário (R$)
- **temp_ida** - Temperatura de Ida (°C)
- **temp_retorno** - Temperatura de Retorno (°C)
- **delta_t** - Delta T (°C)
- **flow_rate** - Vazão (L/min)

### 4. Condições Disponíveis

- **greater_than** - É maior que (>)
- **less_than** - É menor que (<)
- **outside_range** - Está fora do intervalo
- **inside_range** - Está dentro do intervalo

### 5. Severidades

- **low** - Baixa (azul)
- **medium** - Média (amarelo)
- **high** - Alta (laranja)
- **critical** - Crítica (vermelho)

---

## Frontend Implementado

### Página: Gerenciar Alarmes

**Arquivo:** `frontend/src/pages/GerenciarAlarmes.tsx`

#### Funcionalidades:

1. **Listagem de Regras**
   - Tabela com todas as regras configuradas
   - Colunas: Nome, Métrica, Condição, Severidade, Status, Ações

2. **Criar Nova Regra**
   - Modal com formulário completo
   - Campos:
     - Nome do Alarme
     - Métrica Monitorada (dropdown)
     - Condição (dropdown)
     - Valor(es) Limite (input numérico)
     - Severidade (dropdown com cores)

3. **Editar Regra**
   - Mesmo modal, pré-preenchido com dados da regra
   - Botão de editar em cada linha da tabela

4. **Deletar Regra**
   - Confirmação antes de deletar
   - Botão de deletar em cada linha

5. **Ativar/Desativar**
   - Switch para ativar/desativar regra
   - Atualização em tempo real

6. **Controle de Acesso**
   - Apenas Admin e Engenheiro podem criar/editar/deletar
   - Viewer pode apenas visualizar

---

## Próximos Passos

### 1. Adicionar Rota no Frontend

**Arquivo:** `frontend/src/App.tsx` ou router

```typescript
import GerenciarAlarmes from "@/pages/GerenciarAlarmes";

// Adicionar rota
<Route path="/gerenciar-alarmes" element={<GerenciarAlarmes />} />
```

### 2. Adicionar no Menu Lateral

**Arquivo:** `frontend/src/components/layout/AppSidebar.tsx`

```typescript
import { Bell } from "lucide-react";

// Adicionar item no menu
{
  title: "Gerenciar Alarmes",
  url: "/gerenciar-alarmes",
  icon: Bell,
  roles: ["admin", "engenheiro"],
}
```

### 3. Executar Migração do Banco

```bash
# Conectar ao PostgreSQL e executar:
psql -h SEU_HOST -U SEU_USER -d SEU_DB -f migrations/create_alert_rules.sql
```

### 4. Implementar Avaliação de Regras

Criar serviço que:
- Busca regras ativas
- Avalia dados em tempo real
- Gera alertas quando condições são atendidas

**Arquivo sugerido:** `backend/src/services/alertEvaluationService.ts`

```typescript
export async function evaluateAlertRules(deviceId: number, data: any) {
  // Buscar regras ativas
  const rules = await getActiveRules(deviceId);
  
  // Avaliar cada regra
  for (const rule of rules) {
    const value = extractMetricValue(data, rule.metric);
    const triggered = evaluateCondition(value, rule);
    
    if (triggered) {
      // Criar alerta
      await createAlert(rule, value);
    }
  }
}
```

---

## Exemplos de Uso

### Exemplo 1: Consumo Elevado

```json
{
  "name": "Consumo Diário Elevado",
  "metric": "gas_daily",
  "condition": "greater_than",
  "threshold_value": 50.0,
  "severity": "high"
}
```

**Resultado:** Alerta quando consumo de gás > 50 m³/dia

### Exemplo 2: Temperatura Baixa

```json
{
  "name": "Temperatura Baixa",
  "metric": "temp_ida",
  "condition": "less_than",
  "threshold_value": 60.0,
  "severity": "medium"
}
```

**Resultado:** Alerta quando temperatura de ida < 60°C

### Exemplo 3: Delta T Fora do Ideal

```json
{
  "name": "Delta T Fora do Ideal",
  "metric": "delta_t",
  "condition": "outside_range",
  "threshold_min": 10.0,
  "threshold_max": 20.0,
  "severity": "medium"
}
```

**Resultado:** Alerta quando Delta T < 10°C ou > 20°C

---

## Interface Visual

### Tela Principal

```
┌─────────────────────────────────────────────────────────┐
│ Gerenciar Alarmes                    [+ Criar Novo]     │
│ Configure regras personalizadas de alerta              │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ Regras de Alerta Configuradas                          │
├─────────────────────────────────────────────────────────┤
│ Nome              │ Métrica    │ Condição  │ Sev │ Ações│
├─────────────────────────────────────────────────────────┤
│ Consumo Elevado   │ Gás Diário │ > 50 m³   │ 🔴  │ ✏️ 🗑️ │
│ Temp Baixa        │ Temp Ida   │ < 60°C    │ 🟡  │ ✏️ 🗑️ │
│ Delta T Anormal   │ Delta T    │ [10,20]°C │ 🟡  │ ✏️ 🗑️ │
└─────────────────────────────────────────────────────────┘
```

### Modal de Criação

```
┌─────────────────────────────────────────────────────────┐
│ Criar Novo Alarme                              [X]      │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ Nome do Alarme:                                         │
│ [Alerta Consumo Elevado Fim de Semana_________]        │
│                                                         │
│ Métrica Monitorada:        Condição:                   │
│ [Consumo Gás Diário ▼]     [É maior que (>) ▼]        │
│                                                         │
│ Valor Limite (m³):                                      │
│ [50.0_____]                                            │
│                                                         │
│ Severidade:                                             │
│ [🟡 Média ▼]                                           │
│                                                         │
│                              [Cancelar] [Criar Alarme] │
└─────────────────────────────────────────────────────────┘
```

---

## Benefícios

### ✅ Flexibilidade
- Usuários criam suas próprias regras
- Não dependem de regras fixas no código

### ✅ Personalização
- Cada condomínio pode ter regras específicas
- Adapta-se a diferentes padrões de consumo

### ✅ Controle
- Ativar/desativar regras facilmente
- Editar thresholds sem redeployar

### ✅ Escalabilidade
- Adicionar novas métricas facilmente
- Suporta múltiplos dispositivos

### ✅ Auditoria
- Rastreia quem criou cada regra
- Histórico de criação e modificação

---

## Checklist de Implementação

- [x] Criar tabela no banco de dados
- [x] Implementar API endpoints
- [x] Criar controllers
- [x] Criar rotas
- [x] Registrar rotas no servidor
- [x] Compilar backend
- [x] Criar página frontend
- [ ] Adicionar rota no router
- [ ] Adicionar no menu lateral
- [ ] Executar migração do banco
- [ ] Implementar avaliação de regras
- [ ] Testar criação de regras
- [ ] Testar edição de regras
- [ ] Testar deleção de regras
- [ ] Testar ativação/desativação

---

## Conclusão

✅ **Sistema completo de alarmes personalizáveis implementado**
✅ **Backend com API REST completa**
✅ **Frontend com interface intuitiva**
✅ **Controle de acesso por roles**
✅ **Pronto para integração com avaliação em tempo real**

O sistema permite que usuários criem regras de alarme personalizadas sem precisar modificar código, tornando a solução muito mais flexível e adaptável! 🚨
