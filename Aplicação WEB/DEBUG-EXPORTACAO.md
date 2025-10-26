# 🐛 Debug - Erro "Usuário não encontrado"

## Problema

Ao tentar exportar dados, aparece o erro: **"Usuário não encontrado"**

## Diagnóstico Passo a Passo

### 1. Verificar Estrutura do Banco e Usuários

```bash
cd "Aplicação WEB/backend"
node check-user-id-type.js
```

Este script irá mostrar:
- ✅ Estrutura da tabela `user_profiles`
- ✅ Tipo de dado da coluna `id` (deve ser UUID)
- ✅ Usuários existentes no banco
- ✅ Quantidade de dispositivos e leituras

### 2. Verificar Logs do Backend

Após adicionar logs de debug, ao tentar exportar você verá no terminal do backend:

```
📤 Exportação solicitada por userId: a1b2c3d4-e5f6-7890-abcd-ef1234567890
📅 Período: 2025-10-20T00:00:00.000Z a 2025-10-26T23:59:59.999Z
📊 Granularidade: daily
📈 Métricas: [ 'energy', 'gas', 'temp_in', 'temp_out', 'flow' ]
🔍 Buscando usuário com id: a1b2c3d4-e5f6-7890-abcd-ef1234567890
📊 Resultado da busca: 1 usuário(s) encontrado(s)
✅ Usuário encontrado. can_access_device_id: null
⚠️ Usuário não tem device_id específico. Buscando primeiro dispositivo...
📊 Dispositivos encontrados: 1
✅ Usando device_id: 1
🔍 Executando query para device_id: 1
📊 Registros encontrados: 7
📄 Gerando CSV...
✅ CSV gerado com sucesso. Tamanho: 1234 bytes
```

### 3. Possíveis Causas e Soluções

#### Causa 1: userId é UUID mas query espera outro tipo

**Sintoma**: Logs mostram `userId: a1b2c3d4-...` mas query não encontra

**Solução**: Verificar se a query está usando o tipo correto
```sql
-- Se id é UUID, a query deve ser:
SELECT can_access_device_id FROM user_profiles WHERE id = $1::uuid
```

**Correção no código**:
```typescript
const userResult = await pool.query(
  'SELECT can_access_device_id FROM user_profiles WHERE id = $1::uuid',
  [userId]
);
```

#### Causa 2: Token JWT não contém userId

**Sintoma**: Logs mostram `userId: undefined`

**Solução**: Fazer logout e login novamente para gerar novo token

```bash
# No navegador:
# 1. Abra o Console (F12)
# 2. Execute:
localStorage.clear()
# 3. Recarregue a página
# 4. Faça login novamente
```

#### Causa 3: Usuário não existe no banco

**Sintoma**: Logs mostram `Resultado da busca: 0 usuário(s)`

**Solução**: Criar o usuário

**Opção A - Via SQL**:
```sql
-- Conectar ao banco
psql -h localhost -U postgres -d iot_database

-- Criar usuário admin
INSERT INTO user_profiles (id, email, password_hash, full_name, role)
VALUES (
  gen_random_uuid(),
  'admin@condominio.com',
  '$2b$10$YourHashedPasswordHere',  -- Use bcrypt para gerar
  'Administrador',
  'admin'
);
```

**Opção B - Via endpoint de registro**:
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@condominio.com",
    "password": "admin123",
    "full_name": "Administrador",
    "role": "admin"
  }'
```

#### Causa 4: Nenhum dispositivo no sistema

**Sintoma**: Logs mostram `Nenhum dispositivo encontrado no sistema`

**Solução**: Criar um dispositivo
```sql
INSERT INTO devices (device_uuid, name, location)
VALUES (
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890'::uuid,
  'Aquecedor Central',
  'Sala de Máquinas'
);
```

#### Causa 5: Nenhuma leitura no período

**Sintoma**: Logs mostram `Nenhum dado encontrado para o período selecionado`

**Solução**: Iniciar o simulador MQTT
```bash
cd "Aplicação WEB/backend"
node mqtt-simulator.js
```

Aguarde alguns minutos e tente exportar novamente.

### 4. Teste Manual da Query

Conecte ao banco e teste a query manualmente:

```sql
-- Conectar
psql -h localhost -U postgres -d iot_database

-- Listar usuários
SELECT id, email, role, can_access_device_id FROM user_profiles;

-- Testar query com UUID específico (substitua pelo seu)
SELECT can_access_device_id 
FROM user_profiles 
WHERE id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'::uuid;

-- Verificar dispositivos
SELECT * FROM devices;

-- Verificar leituras recentes
SELECT * FROM sensor_readings ORDER BY time DESC LIMIT 5;
```

### 5. Verificar Token JWT

No navegador (Console F12):

```javascript
// Ver o token
const token = localStorage.getItem('token');
console.log('Token:', token);

// Decodificar o token (sem verificar assinatura)
const parts = token.split('.');
const payload = JSON.parse(atob(parts[1]));
console.log('Payload:', payload);
// Deve mostrar: { userId: "...", role: "...", deviceId: ... }
```

### 6. Reiniciar Backend com Logs

```bash
cd "Aplicação WEB/backend"

# Parar o servidor (Ctrl+C)

# Recompilar
npm run build

# Iniciar com logs visíveis
npm run dev
```

Agora tente exportar novamente e observe os logs no terminal.

## Checklist de Verificação

- [ ] Backend está rodando
- [ ] Tabela `user_profiles` existe
- [ ] Coluna `id` é do tipo UUID
- [ ] Usuário existe no banco
- [ ] Token JWT contém `userId`
- [ ] Token JWT não está expirado
- [ ] Há pelo menos 1 dispositivo na tabela `devices`
- [ ] Há leituras na tabela `sensor_readings`
- [ ] Logs do backend aparecem ao tentar exportar

## Solução Rápida

Se nada funcionar, execute este script completo:

```bash
# 1. Verificar banco
cd "Aplicação WEB/backend"
node check-user-id-type.js

# 2. Se não houver usuários, criar via SQL ou endpoint

# 3. Se não houver dispositivos, criar:
# psql -h localhost -U postgres -d iot_database
# INSERT INTO devices (device_uuid, name, location) VALUES (gen_random_uuid(), 'Device 1', 'Local 1');

# 4. Se não houver leituras, iniciar simulador:
node mqtt-simulator.js

# 5. No navegador, limpar cache e fazer login novamente:
# localStorage.clear()
# Recarregar página
# Fazer login

# 6. Tentar exportar novamente
```

## Resultado Esperado

Após as correções, os logs devem mostrar:

```
📤 Exportação solicitada por userId: [UUID válido]
🔍 Buscando usuário com id: [UUID válido]
📊 Resultado da busca: 1 usuário(s) encontrado(s)
✅ Usuário encontrado. can_access_device_id: [número ou null]
✅ Usando device_id: [número]
🔍 Executando query para device_id: [número]
📊 Registros encontrados: [número > 0]
📄 Gerando CSV...
✅ CSV gerado com sucesso. Tamanho: [número] bytes
```

E o arquivo CSV deve ser baixado automaticamente.
