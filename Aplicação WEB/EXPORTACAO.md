# Funcionalidade de Exportação de Dados - ThermoFlow

## Visão Geral

A funcionalidade de **Exportar Dados** permite que usuários com perfil Admin/Síndico e Engenheiro Comgás gerem relatórios personalizados dos dados de telemetria do sistema em formato CSV.

## Acesso

- **Localização**: Menu lateral, entre "Alertas" e "Configuração"
- **Permissões**: Apenas Admin e Engenheiro
- **Ícone**: FileDown (ícone de download)

## Funcionalidades Principais

### 1. Seleção de Período

**Componentes:**
- Dois Date Pickers (Data de Início e Data de Fim)
- Botões de atalho para períodos comuns:
  - Últimos 7 dias
  - Últimos 30 dias
  - Últimos 90 dias

**Validações:**
- Data de fim não pode ser anterior à data de início
- Intervalo máximo: 180 dias
- Ambas as datas são obrigatórias

### 2. Granularidade (Agregação)

**Opções disponíveis:**

- **Dados Horários**: Média (temperaturas) e Soma (kWh, m³) para cada hora
- **Dados Diários**: Média (temperaturas) e Soma (kWh, m³) para cada dia
- **Dados Brutos**: Leituras individuais (limitado a 10.000 registros)

### 3. Seleção de Métricas

**Métricas disponíveis via checkboxes:**

- ✅ Energia Térmica (kWh)
- ✅ Consumo Estimado de Gás (m³)
- ✅ Temperatura de Ida (°C)
- ✅ Temperatura de Retorno (°C)
- ✅ Vazão (L/min)

**Padrão**: Todas as métricas vêm selecionadas

**Validação**: Pelo menos uma métrica deve ser selecionada

### 4. Formato de Exportação

**Formatos suportados:**
- **CSV** (Valores Separados por Vírgula) - Implementado
- **Excel (.xlsx)** - Planejado para versão futura

## Fluxo de Uso

1. Usuário acessa "Exportar Dados" no menu lateral
2. Seleciona o período desejado (manualmente ou via atalhos)
3. Escolhe a granularidade dos dados
4. Marca as métricas que deseja incluir
5. Seleciona o formato (atualmente apenas CSV)
6. Clica em "Gerar e Baixar Relatório"
7. Sistema exibe indicador de carregamento
8. Arquivo é gerado e download inicia automaticamente

## Implementação Técnica

### Backend

**Endpoint**: `POST /export/data`

**Middleware**: 
- `authenticateToken`: Verifica JWT
- Verificação de role (admin ou engenheiro)

**Parâmetros da requisição:**
```json
{
  "startDate": "2025-10-01T00:00:00.000Z",
  "endDate": "2025-10-26T23:59:59.999Z",
  "granularity": "daily",
  "metrics": ["energy", "gas", "temp_in", "temp_out", "flow"],
  "format": "csv"
}
```

**Queries SQL:**

- **Dados Brutos**: SELECT direto com LIMIT 10000
- **Dados Horários**: Agregação com `date_trunc('hour', time)`
- **Dados Diários**: Agregação com `date_trunc('day', time)`

**Otimizações:**
- Uso de índices existentes (`sensor_readings_device_id_time_idx`)
- Queries parametrizadas para prevenir SQL injection
- Limite de registros para dados brutos

**Resposta:**
- Content-Type: `text/csv; charset=utf-8`
- Content-Disposition: `attachment; filename="relatorio_thermoflow_YYYY-MM-DD_a_YYYY-MM-DD.csv"`
- BOM UTF-8 (`\uFEFF`) para compatibilidade com Excel

### Frontend

**Componente**: `src/pages/Exportar.tsx`

**Bibliotecas utilizadas:**
- `react-day-picker`: Calendários de seleção de data
- `date-fns`: Formatação e manipulação de datas
- `shadcn/ui`: Componentes de interface
- `axios`: Requisições HTTP com suporte a blob

**Estados gerenciados:**
- `startDate`, `endDate`: Datas selecionadas
- `granularity`: Nível de agregação
- `metrics`: Objeto com métricas selecionadas
- `format`: Formato de exportação
- `isLoading`: Estado de carregamento

**Validações no frontend:**
- Datas obrigatórias
- Data fim >= Data início
- Intervalo máximo de 180 dias
- Pelo menos uma métrica selecionada

## Segurança

### Autenticação e Autorização
- Endpoint protegido por JWT
- Verificação de role no backend
- Usuário só pode exportar dados do seu próprio device_id

### Validações
- Validação de datas no backend e frontend
- Limite de intervalo (180 dias)
- Limite de registros para dados brutos (10.000)
- Sanitização de parâmetros SQL

### Performance
- Queries otimizadas com agregações
- Uso de índices do banco de dados
- Limite de registros para evitar timeouts
- Indicador de carregamento para feedback ao usuário

## Formato do Arquivo CSV

### Estrutura

```csv
Timestamp,Energia (kWh),Gás (m³),Temp. Ida (°C),Temp. Retorno (°C),Vazão (L/min)
26/10/2025 00:00:00,45.23,12.345,75.5,55.2,180.5
26/10/2025 01:00:00,42.18,11.523,74.8,54.9,178.2
...
```

### Características
- Separador: vírgula (,)
- Encoding: UTF-8 com BOM
- Formato de data: DD/MM/YYYY HH:MM:SS (locale pt-BR)
- Números decimais: ponto (.) como separador
- Compatível com Excel e Google Sheets

## Mensagens de Erro

### Frontend
- "Por favor, selecione as datas de início e fim."
- "A data de fim não pode ser anterior à data de início."
- "O intervalo máximo permitido é de 180 dias."
- "Selecione pelo menos uma métrica para exportar."
- "Erro ao gerar relatório. Tente novamente."

### Backend
- "Todos os campos são obrigatórios"
- "Datas inválidas"
- "Data de fim não pode ser anterior à data de início"
- "Intervalo máximo permitido é de 180 dias"
- "Nenhum dado encontrado para o período selecionado"
- "Acesso negado. Apenas Admin e Engenheiro podem exportar dados."

## Melhorias Futuras

### Curto Prazo
- [ ] Suporte a formato Excel (.xlsx)
- [ ] Agregação mensal
- [ ] Preview dos dados antes de exportar

### Médio Prazo
- [ ] Exportação agendada (relatórios automáticos)
- [ ] Envio por email
- [ ] Gráficos incluídos no relatório

### Longo Prazo
- [ ] Exportação de múltiplos dispositivos (para admin)
- [ ] Templates de relatório personalizados
- [ ] Comparação entre períodos
- [ ] Exportação para formatos adicionais (JSON, XML)

## Testes Recomendados

### Testes Funcionais
1. Exportar com diferentes períodos
2. Testar cada granularidade
3. Exportar com diferentes combinações de métricas
4. Validar formato do CSV gerado
5. Testar botões de atalho de período

### Testes de Validação
1. Tentar exportar sem selecionar datas
2. Selecionar data fim anterior à data início
3. Selecionar intervalo maior que 180 dias
4. Tentar exportar sem métricas selecionadas

### Testes de Segurança
1. Tentar acessar como usuário zelador
2. Tentar acessar sem autenticação
3. Tentar exportar dados de outro device_id

### Testes de Performance
1. Exportar período máximo (180 dias)
2. Exportar dados brutos (10.000 registros)
3. Verificar tempo de resposta

## Suporte

Para problemas ou dúvidas sobre a funcionalidade de exportação:
1. Verifique as mensagens de erro exibidas
2. Confirme que seu usuário tem permissão (Admin ou Engenheiro)
3. Verifique se há dados disponíveis para o período selecionado
4. Consulte os logs do backend para erros detalhados
