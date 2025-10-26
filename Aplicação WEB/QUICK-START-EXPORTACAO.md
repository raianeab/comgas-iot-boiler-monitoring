# 🚀 Quick Start - Exportação de Dados

## Início Rápido (5 minutos)

### 1. Iniciar o Sistema
```bash
# Terminal 1 - Backend
cd "Aplicação WEB/backend"
npm run dev

# Terminal 2 - Frontend  
cd "Aplicação WEB/frontend"
npm run dev
```

### 2. Fazer Login
- Acesse: http://localhost:5173
- Login: `admin@condominio.com` / `admin123`
- Ou: `engenheiro@comgas.com` / `eng123`

### 3. Exportar Dados
1. Clique em **"Exportar Dados"** no menu lateral
2. Clique em **"Últimos 7 dias"**
3. Clique em **"Gerar e Baixar Relatório"**
4. Pronto! O arquivo CSV será baixado

## 📋 Opções Disponíveis

### Períodos Rápidos
- **Últimos 7 dias**: Semana atual
- **Últimos 30 dias**: Mês atual
- **Últimos 90 dias**: Trimestre

### Granularidade
- **Horária**: Dados agregados por hora
- **Diária**: Dados agregados por dia (padrão)
- **Bruta**: Leituras individuais (máx 10k)

### Métricas
- ✅ Energia (kWh)
- ✅ Gás (m³)
- ✅ Temperatura Ida (°C)
- ✅ Temperatura Retorno (°C)
- ✅ Vazão (L/min)

## ⚠️ Limites

- **Intervalo máximo**: 180 dias
- **Dados brutos**: 10.000 registros
- **Acesso**: Apenas Admin e Engenheiro

## 🎯 Casos de Uso Comuns

### Relatório Mensal
1. Selecione primeiro e último dia do mês
2. Granularidade: **Diária**
3. Todas as métricas marcadas
4. Exportar

### Análise Detalhada (Última Semana)
1. Clique "Últimos 7 dias"
2. Granularidade: **Horária**
3. Selecione métricas específicas
4. Exportar

### Dados Completos (Trimestre)
1. Clique "Últimos 90 dias"
2. Granularidade: **Diária**
3. Todas as métricas
4. Exportar

## 📊 Abrir no Excel

1. Abra o Excel
2. Arquivo > Abrir > Selecione o CSV
3. Os dados devem aparecer formatados corretamente
4. Se houver problemas de encoding:
   - Dados > Obter Dados > De Arquivo > Do Texto/CSV
   - Selecione o arquivo
   - Encoding: UTF-8

## 🐛 Problemas Comuns

**"Nenhum dado encontrado"**
→ Certifique-se de que há dados no período selecionado

**Menu não aparece**
→ Faça login como Admin ou Engenheiro

**Erro 403**
→ Você não tem permissão (apenas Admin/Engenheiro)

**Caracteres estranhos no Excel**
→ Use "Importar Dados" com encoding UTF-8

## 📞 Suporte

Consulte a documentação completa em:
- `EXPORTACAO.md` - Documentação detalhada
- `TESTE-EXPORTACAO.md` - Guia de testes completo
- `RESUMO-EXPORTACAO.md` - Visão geral da implementação
