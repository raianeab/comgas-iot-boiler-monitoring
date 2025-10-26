# 🔧 Correções Aplicadas - Exportação de Dados

## Problema Identificado

**Erro**: `relation "users" does not exist`

**Causa**: O código estava tentando acessar uma tabela `users` que não existe no banco de dados.

## Correções Realizadas

### 1. Nome da Tabela de Usuários ✅

**Problema**: Código usava `users`, mas a tabela se chama `user_profiles`

**Antes:**
```typescript
const userResult = await pool.query(
  'SELECT device_id FROM users WHERE id = $1',
  [userId]
);
```

**Depois:**
```typescript
const userResult = await pool.query(
  'SELECT can_access_device_id FROM user_profiles WHERE id = $1',
  [userId]
);
```

### 2. Nome da Coluna de Device ID ✅

**Problema**: Coluna se chama `can_access_device_id`, não `device_id`

**Correção**: Atualizado para usar o nome correto da coluna

### 3. Tratamento de Device ID NULL ✅

**Problema**: Usuários podem ter `can_access_device_id = NULL` (acesso a todos os dispositivos)

**Solução**: Quando NULL, buscar o primeiro dispositivo disponível:
```typescript
let finalDeviceId = deviceId;
if (!finalDeviceId) {
  const deviceResult = await pool.query('SELECT id FROM devices LIMIT 1');
  if (deviceResult.rows.length === 0) {
    return res.status(404).json({ error: 'Nenhum dispositivo encontrado no sistema' });
  }
  finalDeviceId = deviceResult.rows[0].id;
}
```

### 4. Nomes das Colunas da Tabela sensor_readings ✅

**Problema**: Código usava nomes de colunas diferentes do schema

**Schema Real:**
- `temperature_ida` (não `temp_in`)
- `temperature_retorno` (não `temp_out`)
- `flow_rate_lpm` (não `flow_rate`)
- `calculated_kwh` (não `energy_kwh`)
- **Não existe** `gas_m3` (precisa ser calculado)

**Correção**: Mapeamento correto com aliases:
```sql
-- Energia
calculated_kwh as energy_kwh

-- Gás (calculado a partir de kWh)
(calculated_kwh / 10.0) as gas_m3

-- Temperaturas
temperature_ida as temp_in
temperature_retorno as temp_out

-- Vazão
flow_rate_lpm as flow_rate
```

### 5. Cálculo de Consumo de Gás ✅

**Problema**: Coluna `gas_m3` não existe no banco

**Solução**: Calcular a partir de `calculated_kwh` usando o valor calorífico padrão (10 kWh/m³):
```sql
SUM(calculated_kwh / 10.0) as gas_m3
```

## Estrutura do Banco de Dados

### Tabela: user_profiles
```sql
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) NOT NULL,
    can_access_device_id INTEGER REFERENCES devices(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Tabela: sensor_readings
```sql
CREATE TABLE sensor_readings (
    time TIMESTAMPTZ NOT NULL,
    device_id INTEGER NOT NULL REFERENCES devices(id),
    temperature_ida REAL,
    temperature_retorno REAL,
    flow_rate_lpm REAL,
    calculated_kwh REAL
);
```

## Como Testar Agora

### 1. Reiniciar o Backend
```bash
cd "Aplicação WEB/backend"

# Parar o servidor (Ctrl+C)
# Recompilar
npm run build

# Iniciar novamente
npm run dev
```

### 2. Verificar se Há Dados no Banco
```sql
-- Conectar ao PostgreSQL
psql -h localhost -U postgres -d iot_database

-- Verificar dispositivos
SELECT * FROM devices;

-- Verificar usuários
SELECT id, email, role, can_access_device_id FROM user_profiles;

-- Verificar leituras
SELECT COUNT(*) FROM sensor_readings;
SELECT * FROM sensor_readings ORDER BY time DESC LIMIT 5;
```

### 3. Testar a Exportação

1. Acesse http://localhost:5173
2. Login: `admin@condominio.com` / `admin123`
3. Clique em "Exportar Dados"
4. Clique em "Últimos 7 dias"
5. Clique em "Gerar e Baixar Relatório"

**Resultado Esperado**: Download do arquivo CSV com os dados

## Possíveis Problemas Restantes

### "Nenhum dado encontrado para o período selecionado"

**Causa**: Não há leituras na tabela `sensor_readings`

**Solução**: Iniciar o simulador MQTT
```bash
cd "Aplicação WEB/backend"
node mqtt-simulator.js
```

Aguarde alguns minutos para que dados sejam gerados, depois tente exportar novamente.

### "Nenhum dispositivo encontrado no sistema"

**Causa**: Tabela `devices` está vazia

**Solução**: Inserir um dispositivo
```sql
INSERT INTO devices (device_uuid, name, location) 
VALUES (
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890'::uuid,
  'Aquecedor Central',
  'Sala de Máquinas'
);
```

### "Usuário não encontrado"

**Causa**: Usuário não existe na tabela `user_profiles`

**Solução**: Verificar se o usuário foi criado corretamente
```sql
SELECT * FROM user_profiles WHERE email = 'admin@condominio.com';
```

Se não existir, criar via endpoint de registro ou diretamente no banco.

## Resumo das Mudanças

✅ Corrigido nome da tabela: `users` → `user_profiles`
✅ Corrigido nome da coluna: `device_id` → `can_access_device_id`
✅ Adicionado tratamento para `can_access_device_id = NULL`
✅ Corrigidos nomes das colunas de `sensor_readings`
✅ Adicionado cálculo de `gas_m3` a partir de `calculated_kwh`
✅ Código compilado sem erros
✅ Queries SQL validadas

## Próximos Passos

1. **Reiniciar o backend** com as correções
2. **Verificar se há dados** no banco
3. **Testar a exportação** no navegador
4. Se ainda houver erro, verificar os logs do backend e do navegador

## Arquivos Modificados

- `Aplicação WEB/backend/src/controllers/exportController.ts` - Correções principais
- `Aplicação WEB/frontend/src/pages/Exportar.tsx` - Correção de conflito de nomes
- `Aplicação WEB/backend/src/routes/exportRoutes.ts` - Criado
- `Aplicação WEB/backend/src/server.ts` - Rota registrada

## Documentação Adicional

- `EXPORTACAO.md` - Documentação completa da funcionalidade
- `TESTE-EXPORTACAO.md` - Guia de testes
- `TROUBLESHOOTING-EXPORTACAO.md` - Guia de resolução de problemas
- `QUICK-START-EXPORTACAO.md` - Início rápido
