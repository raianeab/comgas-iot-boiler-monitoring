# 🔧 Troubleshooting - Exportação de Dados

## Problema: "Erro ao exportar" ao clicar em Gerar Relatório

### Passo 1: Verificar se o Backend está Rodando

```bash
# Verificar se o backend está ativo
curl http://localhost:3000
# Deve retornar: {"status":"ok","message":"API IoT Backend está funcionando",...}
```

Se não estiver rodando:
```bash
cd "Aplicação WEB/backend"
npm run dev
```

### Passo 2: Verificar Console do Navegador

1. Abra o DevTools (F12)
2. Vá para a aba **Console**
3. Tente exportar novamente
4. Procure por erros em vermelho

**Erros Comuns:**

#### Erro: "Failed to fetch" ou "Network Error"
**Causa**: Backend não está rodando ou URL incorreta
**Solução**: 
```bash
# Iniciar o backend
cd "Aplicação WEB/backend"
npm run dev
```

#### Erro: "401 Unauthorized"
**Causa**: Token JWT expirado ou inválido
**Solução**: Faça logout e login novamente

#### Erro: "403 Forbidden"
**Causa**: Usuário não tem permissão (não é Admin ou Engenheiro)
**Solução**: Faça login com usuário Admin ou Engenheiro

#### Erro: "404 Not Found"
**Causa**: Rota não encontrada ou nenhum dado no período
**Solução**: 
- Verifique se o backend foi reiniciado após as mudanças
- Verifique se há dados no banco para o período selecionado

### Passo 3: Verificar Logs do Backend

No terminal onde o backend está rodando, procure por:

```
Erro ao exportar dados: ...
```

**Erros Comuns no Backend:**

#### "Usuário não encontrado"
**Causa**: Usuário logado não existe no banco
**Solução**: Verifique se o usuário foi criado corretamente

#### "Nenhum dado encontrado para o período selecionado"
**Causa**: Não há dados de telemetria no período
**Solução**: 
```bash
# Iniciar o simulador MQTT para gerar dados
cd "Aplicação WEB/backend"
node mqtt-simulator.js
```

#### Erro de SQL
**Causa**: Query SQL malformada ou tabela não existe
**Solução**: Verifique se as tabelas foram criadas:
```sql
-- Conectar ao banco e verificar
SELECT * FROM sensor_readings LIMIT 1;
```

### Passo 4: Verificar Rede (DevTools)

1. Abra DevTools (F12)
2. Vá para a aba **Network**
3. Tente exportar novamente
4. Procure pela requisição `POST /export/data`
5. Clique nela e veja:
   - **Status**: Deve ser 200 (sucesso)
   - **Response**: Se for erro, verá a mensagem

**Status Codes:**

- **200**: Sucesso ✅
- **400**: Dados inválidos (verifique datas e métricas)
- **401**: Não autenticado (faça login novamente)
- **403**: Sem permissão (use Admin ou Engenheiro)
- **404**: Nenhum dado encontrado
- **500**: Erro no servidor (veja logs do backend)

### Passo 5: Verificar Dados no Banco

```bash
# Conectar ao PostgreSQL
psql -h localhost -U postgres -d iot_database

# Verificar se há dados
SELECT COUNT(*) FROM sensor_readings;

# Verificar dados recentes
SELECT * FROM sensor_readings ORDER BY time DESC LIMIT 5;

# Verificar device_id do usuário
SELECT id, email, device_id FROM users WHERE email = 'admin@condominio.com';
```

### Passo 6: Testar Endpoint Diretamente

```bash
# Obter token (faça login primeiro e copie o token do localStorage)
# No console do navegador: localStorage.getItem('token')

# Testar endpoint
curl -X POST http://localhost:3000/export/data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN_AQUI" \
  -d '{
    "startDate": "2025-10-20T00:00:00.000Z",
    "endDate": "2025-10-26T23:59:59.999Z",
    "granularity": "daily",
    "metrics": ["energy", "gas", "temp_in", "temp_out", "flow"],
    "format": "csv"
  }'
```

### Passo 7: Verificar Variáveis de Ambiente

```bash
# Verificar .env do backend
cd "Aplicação WEB/backend"
cat .env

# Deve conter:
# DB_HOST=...
# DB_PORT=5432
# DB_NAME=iot_database
# DB_USER=postgres
# DB_PASSWORD=...
# JWT_SECRET=...
```

### Passo 8: Reiniciar Tudo

Se nada funcionar, reinicie tudo:

```bash
# 1. Parar todos os processos (Ctrl+C em cada terminal)

# 2. Recompilar backend
cd "Aplicação WEB/backend"
npm run build

# 3. Iniciar backend
npm run dev

# 4. Em outro terminal, iniciar frontend
cd "Aplicação WEB/frontend"
npm run dev

# 5. Em outro terminal, iniciar simulador (opcional)
cd "Aplicação WEB/backend"
node mqtt-simulator.js

# 6. Limpar cache do navegador (Ctrl+Shift+Delete)

# 7. Fazer login novamente
```

## Checklist de Verificação

- [ ] Backend está rodando na porta 3000
- [ ] Frontend está rodando na porta 5173
- [ ] Usuário está logado como Admin ou Engenheiro
- [ ] Token JWT está válido (não expirado)
- [ ] Há dados no banco de dados (sensor_readings)
- [ ] Datas selecionadas são válidas
- [ ] Pelo menos uma métrica está selecionada
- [ ] Console do navegador não mostra erros
- [ ] Logs do backend não mostram erros
- [ ] Endpoint /export/data está registrado

## Mensagens de Erro Específicas

### "Todos os campos são obrigatórios"
**Problema**: Algum campo não foi enviado
**Solução**: Verifique se startDate, endDate, granularity, metrics e format estão preenchidos

### "Datas inválidas"
**Problema**: Formato de data incorreto
**Solução**: Datas devem estar em formato ISO (YYYY-MM-DDTHH:mm:ss.sssZ)

### "Data de fim não pode ser anterior à data de início"
**Problema**: endDate < startDate
**Solução**: Selecione datas corretas

### "Intervalo máximo permitido é de 180 dias"
**Problema**: Período muito longo
**Solução**: Reduza o intervalo para no máximo 180 dias

### "Usuário não encontrado"
**Problema**: ID do usuário não existe no banco
**Solução**: Verifique se o usuário foi criado corretamente

### "Nenhum dado encontrado para o período selecionado"
**Problema**: Não há telemetria no período
**Solução**: 
1. Inicie o simulador MQTT
2. Aguarde alguns minutos
3. Tente novamente com período mais recente

### "Acesso negado. Apenas Admin e Engenheiro podem exportar dados."
**Problema**: Usuário não tem permissão
**Solução**: Faça login com:
- admin@condominio.com / admin123
- engenheiro@comgas.com / eng123

## Teste Rápido

Execute este teste para verificar se tudo está funcionando:

```bash
# 1. Verificar backend
curl http://localhost:3000
# Esperado: {"status":"ok",...}

# 2. Verificar dados no banco
# (conecte ao PostgreSQL e execute)
SELECT COUNT(*) FROM sensor_readings;
# Esperado: número > 0

# 3. No navegador:
# - Abra http://localhost:5173
# - Login: admin@condominio.com / admin123
# - Clique em "Exportar Dados"
# - Clique em "Últimos 7 dias"
# - Clique em "Gerar e Baixar Relatório"
# - Esperado: Download do arquivo CSV
```

## Ainda com Problemas?

Se após todos esses passos ainda houver erro:

1. **Copie a mensagem de erro exata** do console do navegador
2. **Copie os logs do backend** do terminal
3. **Verifique o status HTTP** na aba Network do DevTools
4. **Tire um screenshot** da tela de erro

Com essas informações será possível identificar o problema específico.
