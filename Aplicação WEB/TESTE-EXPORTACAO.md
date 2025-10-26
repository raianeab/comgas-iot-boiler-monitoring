# Guia de Teste - Funcionalidade de Exportação

## Pré-requisitos

1. Backend rodando na porta 3000
2. Frontend rodando na porta 5173
3. Banco de dados PostgreSQL com dados de telemetria
4. Simulador MQTT gerando dados (opcional, mas recomendado)

## Passo a Passo para Testar

### 1. Iniciar os Serviços

```bash
# Terminal 1 - Backend
cd "Aplicação WEB/backend"
npm run dev

# Terminal 2 - Frontend
cd "Aplicação WEB/frontend"
npm run dev

# Terminal 3 - Simulador (opcional)
cd "Aplicação WEB/backend"
node mqtt-simulator.js
```

### 2. Fazer Login

1. Acesse http://localhost:5173
2. Faça login com um usuário Admin ou Engenheiro:
   - **Admin**: email: `admin@condominio.com`, senha: `admin123`
   - **Engenheiro**: email: `engenheiro@comgas.com`, senha: `eng123`

### 3. Acessar a Página de Exportação

1. No menu lateral, clique em **"Exportar Dados"**
2. A página deve carregar com todos os campos vazios

### 4. Teste Básico - Exportação Simples

1. Clique no botão **"Últimos 7 dias"**
2. Verifique que as datas foram preenchidas automaticamente
3. Mantenha a granularidade em **"Dados Diários"** (padrão)
4. Mantenha todas as métricas selecionadas
5. Clique em **"Gerar e Baixar Relatório"**
6. Aguarde o indicador de carregamento
7. O arquivo CSV deve ser baixado automaticamente
8. Abra o arquivo no Excel ou editor de texto
9. Verifique se os dados estão corretos

### 5. Teste de Validações

#### Teste 5.1: Sem datas selecionadas
1. Limpe as datas (se houver)
2. Clique em "Gerar e Baixar Relatório"
3. **Esperado**: Toast de erro "Por favor, selecione as datas de início e fim."

#### Teste 5.2: Data fim anterior à data início
1. Selecione Data de Início: 26/10/2025
2. Selecione Data de Fim: 20/10/2025
3. Clique em "Gerar e Baixar Relatório"
4. **Esperado**: Toast de erro "A data de fim não pode ser anterior à data de início."

#### Teste 5.3: Intervalo maior que 180 dias
1. Selecione Data de Início: 01/01/2025
2. Selecione Data de Fim: 26/10/2025
3. Clique em "Gerar e Baixar Relatório"
4. **Esperado**: Toast de erro "O intervalo máximo permitido é de 180 dias."

#### Teste 5.4: Sem métricas selecionadas
1. Desmarque todas as métricas
2. Clique em "Gerar e Baixar Relatório"
3. **Esperado**: Toast de erro "Selecione pelo menos uma métrica para exportar."

### 6. Teste de Granularidades

#### Teste 6.1: Dados Horários
1. Selecione "Últimos 7 dias"
2. Selecione **"Dados Horários"**
3. Gere o relatório
4. **Esperado**: CSV com dados agregados por hora (24 linhas por dia)

#### Teste 6.2: Dados Diários
1. Selecione "Últimos 30 dias"
2. Selecione **"Dados Diários"**
3. Gere o relatório
4. **Esperado**: CSV com dados agregados por dia (30 linhas)

#### Teste 6.3: Dados Brutos
1. Selecione "Últimos 7 dias"
2. Selecione **"Dados Brutos"**
3. Gere o relatório
4. **Esperado**: CSV com leituras individuais (máximo 10.000 registros)

### 7. Teste de Métricas Selecionadas

1. Selecione "Últimos 7 dias"
2. Desmarque todas as métricas exceto:
   - ✅ Energia Térmica (kWh)
   - ✅ Consumo Estimado de Gás (m³)
3. Gere o relatório
4. **Esperado**: CSV com apenas 3 colunas (Timestamp, Energia, Gás)

### 8. Teste de Botões de Atalho

#### Teste 8.1: Últimos 7 dias
1. Clique em "Últimos 7 dias"
2. **Esperado**: Datas preenchidas com intervalo de 7 dias

#### Teste 8.2: Últimos 30 dias
1. Clique em "Últimos 30 dias"
2. **Esperado**: Datas preenchidas com intervalo de 30 dias

#### Teste 8.3: Últimos 90 dias
1. Clique em "Últimos 90 dias"
2. **Esperado**: Datas preenchidas com intervalo de 90 dias

### 9. Teste de Segurança

#### Teste 9.1: Acesso como Zelador
1. Faça logout
2. Faça login como zelador: `zelador@condominio.com` / `zelador123`
3. **Esperado**: Menu "Exportar Dados" não deve aparecer na sidebar

#### Teste 9.2: Acesso direto à URL
1. Ainda logado como zelador
2. Tente acessar diretamente: http://localhost:5173/exportar
3. **Esperado**: Página carrega mas ao tentar exportar deve retornar erro 403

### 10. Teste de Performance

1. Selecione intervalo máximo (180 dias)
2. Selecione "Dados Brutos"
3. Gere o relatório
4. **Esperado**: 
   - Indicador de carregamento aparece
   - Relatório é gerado em menos de 10 segundos
   - Arquivo contém no máximo 10.000 registros

### 11. Verificação do Arquivo CSV

Abra o arquivo CSV gerado e verifique:

1. **Encoding**: Deve abrir corretamente no Excel sem caracteres estranhos
2. **Cabeçalhos**: Devem estar em português
3. **Formato de data**: DD/MM/YYYY HH:MM:SS
4. **Números decimais**: Devem usar ponto (.) como separador
5. **Dados**: Devem estar consistentes e ordenados por timestamp

### 12. Teste de Casos Extremos

#### Teste 12.1: Período sem dados
1. Selecione um período muito antigo (ex: 01/01/2020 a 07/01/2020)
2. Gere o relatório
3. **Esperado**: Erro "Nenhum dado encontrado para o período selecionado"

#### Teste 12.2: Múltiplas exportações consecutivas
1. Gere 3 relatórios seguidos com diferentes configurações
2. **Esperado**: Todos devem ser baixados corretamente

## Checklist de Testes

- [ ] Login com usuário Admin
- [ ] Login com usuário Engenheiro
- [ ] Menu "Exportar Dados" visível para Admin/Engenheiro
- [ ] Menu "Exportar Dados" oculto para Zelador
- [ ] Botão "Últimos 7 dias" funciona
- [ ] Botão "Últimos 30 dias" funciona
- [ ] Botão "Últimos 90 dias" funciona
- [ ] Date Picker de início funciona
- [ ] Date Picker de fim funciona
- [ ] Validação: datas obrigatórias
- [ ] Validação: data fim >= data início
- [ ] Validação: intervalo máximo 180 dias
- [ ] Validação: pelo menos uma métrica
- [ ] Granularidade "Dados Horários" funciona
- [ ] Granularidade "Dados Diários" funciona
- [ ] Granularidade "Dados Brutos" funciona
- [ ] Seleção de métricas individuais funciona
- [ ] Indicador de carregamento aparece
- [ ] Download automático do arquivo
- [ ] Arquivo CSV abre corretamente no Excel
- [ ] Dados no CSV estão corretos
- [ ] Toast de sucesso aparece
- [ ] Toast de erro aparece quando necessário
- [ ] Acesso negado para usuários não autorizados

## Problemas Comuns e Soluções

### Problema: "Nenhum dado encontrado"
**Solução**: Certifique-se de que o simulador MQTT está rodando e gerando dados

### Problema: Arquivo CSV com caracteres estranhos no Excel
**Solução**: O arquivo já inclui BOM UTF-8. Tente abrir com "Importar Dados" no Excel

### Problema: Erro 403 ao exportar
**Solução**: Verifique se está logado como Admin ou Engenheiro

### Problema: Timeout ao exportar período longo
**Solução**: Reduza o intervalo ou use granularidade maior (diária em vez de horária)

### Problema: Menu "Exportar Dados" não aparece
**Solução**: Verifique se o usuário tem role "admin" ou "engenheiro"

## Logs para Debug

### Backend
```bash
# Verificar se a rota foi registrada
# Deve aparecer no console ao iniciar o servidor
```

### Frontend
```javascript
// Abra o DevTools (F12) e verifique:
// - Network tab: requisição POST para /export/data
// - Console: erros de JavaScript
```

## Conclusão

Se todos os testes passarem, a funcionalidade está pronta para uso em produção!
