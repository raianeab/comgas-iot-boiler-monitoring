# 🔧 CORREÇÃO: Erro ao Listar Regras de Alarme

## Problema Identificado

Ao acessar "Gerenciar Alarmes", a página ficava "Carregando..." por muito tempo e depois mostrava "Nenhuma regra configurada", mesmo tendo regras criadas.

## Causa Raiz

A query SQL no controller estava tentando buscar uma coluna que não existe:

```sql
-- ❌ ANTES (INCORRETO)
SELECT 
  ar.*,
  up.name as created_by_name  -- ❌ Coluna 'name' não existe em user_profiles
FROM alert_rules ar
LEFT JOIN user_profiles up ON ar.created_by = up.id
```

**Erro no banco:**
```
ERROR: column up.name does not exist
HINT: Perhaps you meant to reference the column "ar.name".
```

## Solução Aplicada

Alterado para usar `email` em vez de `name`:

```sql
-- ✅ DEPOIS (CORRETO)
SELECT 
  ar.*,
  up.email as created_by_email  -- ✅ Coluna 'email' existe
FROM alert_rules ar
LEFT JOIN user_profiles up ON ar.created_by = up.id
```

## Arquivo Corrigido

**`backend/src/controllers/alertRulesController.ts`**

Linha ~40:
```typescript
const result = await pool.query(
  `SELECT 
    ar.*,
    up.email as created_by_email
  FROM alert_rules ar
  LEFT JOIN user_profiles up ON ar.created_by = up.id
  WHERE ar.device_id = $1
  ORDER BY ar.created_at DESC`,
  [deviceId]
);
```

## Estrutura Correta das Tabelas

### user_profiles
```
id: UUID
email: VARCHAR
role: VARCHAR
can_access_device_id: INTEGER
created_at: TIMESTAMPTZ
```

**Nota:** Não tem coluna `name`!

### alert_rules
```
id: SERIAL
device_id: INTEGER
name: VARCHAR
metric: VARCHAR
condition: VARCHAR
threshold_value: REAL
threshold_min: REAL
threshold_max: REAL
severity: VARCHAR
is_active: BOOLEAN
created_by: UUID  ← Referencia user_profiles.id
created_at: TIMESTAMPTZ
updated_at: TIMESTAMPTZ
```

## Como Testar a Correção

### 1. Recompilar Backend
```bash
cd "Aplicação WEB/backend"
npm run build
```

### 2. Reiniciar Backend
```bash
npm run dev
```

### 3. Testar no Frontend
1. Acessar: `http://localhost:5173/gerenciar-alarmes`
2. Deve carregar rapidamente
3. Deve mostrar regras existentes (se houver)

### 4. Verificar Logs do Backend
```
GET /api/alert-rules 200 OK
```

Não deve mostrar erros de SQL.

## Script de Teste

Criado script para testar o sistema:

**`backend/scripts/test-alert-rules.js`**

Execute:
```bash
node scripts/test-alert-rules.js
```

Deve mostrar:
```
✅ Tabela alert_rules existe
✅ Regras encontradas: X
✅ Teste concluído!
```

## Verificação Manual no Banco

```sql
-- Verificar se há regras
SELECT COUNT(*) FROM alert_rules;

-- Listar regras com email do criador
SELECT 
  ar.id,
  ar.name,
  ar.metric,
  ar.condition,
  ar.severity,
  ar.is_active,
  up.email as created_by
FROM alert_rules ar
LEFT JOIN user_profiles up ON ar.created_by = up.id;
```

## Resultado Esperado

### Antes da Correção:
```
Frontend: "Carregando..." → Timeout → "Nenhuma regra configurada"
Backend: ERROR: column up.name does not exist
```

### Depois da Correção:
```
Frontend: "Carregando..." → Lista de regras aparece rapidamente
Backend: GET /api/alert-rules 200 OK
```

## Checklist de Verificação

- [x] Corrigir query SQL no controller
- [x] Recompilar backend
- [x] Testar endpoint manualmente
- [ ] Reiniciar backend
- [ ] Testar no frontend
- [ ] Verificar que regras aparecem

## Conclusão

✅ **Problema corrigido!**

A query agora usa `up.email` em vez de `up.name`, que é a coluna correta na tabela `user_profiles`.

O frontend deve carregar as regras rapidamente agora! 🚀
