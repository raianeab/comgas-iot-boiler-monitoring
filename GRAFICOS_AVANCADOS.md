# 📊 Gráficos Avançados - Guia Completo

## ✨ Novas Funcionalidades Implementadas

### 1. 🔍 Zoom e Pan
**Como usar:**
- Arraste a barra inferior (Brush) para selecionar um intervalo específico
- O gráfico principal amplia automaticamente a área selecionada
- Clique em "Reset Zoom" para voltar à visualização completa

**Benefícios:**
- Investigação detalhada de picos ou vales
- Análise precisa de intervalos específicos
- Navegação fluida pela linha do tempo

---

### 2. 📈 Sobreposição de Múltiplas Métricas
**Como usar:**
1. Clique no botão "Métricas (X)"
2. Marque/desmarque as métricas desejadas
3. Visualize múltiplas linhas simultaneamente

**Métricas disponíveis:**
- 🔵 Energia Térmica (kWh) - Azul
- 🟠 Gás Estimado (m³) - Laranja
- 🔴 Temperatura de Ida (°C) - Vermelho
- 🟣 Temperatura de Retorno (°C) - Roxo
- 🔵 Vazão (L/min) - Ciano

**Benefícios:**
- Identificação de correlações entre métricas
- Análise de causa e efeito
- Visão holística do sistema

---

### 3. 📊 Comparativo com Período Anterior
**Como usar:**
- Marque a opção "Comparar com período anterior"
- Linhas tracejadas mostram dados do período anterior
- Linhas sólidas mostram dados atuais

**Benefícios:**
- Identificação de mudanças de padrão
- Detecção de tendências emergentes
- Comparação visual direta

---

### 4. ⚠️ Exibição de Limiares
**Como usar:**
1. Clique no botão "Limiares"
2. Configure valores limite para cada métrica
3. Marque "Exibir" para mostrar linhas horizontais no gráfico

**Funcionalidades:**
- Linhas tracejadas indicam limites configurados
- Cores correspondem às métricas
- Labels identificam cada limite

**Benefícios:**
- Visualização imediata de valores fora do limite
- Contexto para tomada de decisão
- Monitoramento proativo

---

### 5. 🚨 Marcadores de Eventos/Alertas
**Como funciona:**
- Linhas verticais vermelhas marcam momentos de alerta
- Ícone ⚠ indica a posição exata
- Contador mostra total de alertas no período

**Benefícios:**
- Conexão visual entre eventos e dados
- Análise de causa raiz facilitada
- Identificação rápida de anomalias

---

### 6. 💡 Tooltips Interativos
**Como usar:**
- Passe o mouse sobre qualquer ponto do gráfico
- Tooltip mostra:
  - Timestamp exato
  - Valores de todas as métricas visíveis
  - Indicação de período (atual/anterior)
  - Alertas no momento (se houver)

**Benefícios:**
- Acesso preciso às informações
- Comparação instantânea de valores
- Eliminação de consultas à tabela

---

## 🎯 Casos de Uso

### Investigação de Pico de Consumo
1. Identifique o pico no gráfico
2. Use zoom para ampliar o período
3. Ative múltiplas métricas para ver correlações
4. Verifique se há alertas no momento
5. Compare com período anterior

### Monitoramento de Limites
1. Configure limiares para métricas críticas
2. Ative "Exibir" para visualizar limites
3. Identifique rapidamente valores fora do esperado
4. Investigue causas com zoom e tooltips

### Análise de Tendências
1. Selecione período longo (7 ou 30 dias)
2. Ative comparação com período anterior
3. Identifique mudanças de padrão
4. Use zoom para detalhes específicos

### Diagnóstico de Alertas
1. Visualize marcadores de alertas no gráfico
2. Use zoom para ampliar o momento do alerta
3. Ative múltiplas métricas para ver contexto
4. Analise valores no tooltip

---

## 🚀 Onde Usar

### Dashboard
- Monitoramento em tempo real
- Últimas 100 leituras
- Alertas recentes integrados
- Todas as funcionalidades disponíveis

### Histórico
- Análise de períodos longos (24h, 7d, 30d)
- Comparação de tendências
- Estatísticas do período
- Todas as funcionalidades disponíveis

---

## 💻 Atalhos e Dicas

### Navegação Rápida
- **Arraste na barra inferior**: Zoom em intervalo
- **Clique em "Reset Zoom"**: Voltar à visualização completa
- **Hover no gráfico**: Ver detalhes instantâneos
- **Clique na legenda**: Ocultar/mostrar métrica

### Melhores Práticas
1. **Comece com uma métrica**: Entenda o comportamento individual
2. **Adicione métricas relacionadas**: Identifique correlações
3. **Configure limiares**: Estabeleça referências visuais
4. **Use zoom para detalhes**: Investigue anomalias
5. **Compare períodos**: Identifique mudanças de padrão

### Performance
- Gráfico otimizado para até 1000 pontos
- Renderização suave e responsiva
- Animações de 500ms para transições
- Atualização automática de dados

---

## 🎨 Personalização

### Cores das Métricas
Cada métrica tem cor única para fácil identificação:
- Energia: Azul (#3b82f6)
- Gás: Laranja (#f59e0b)
- Temp. Ida: Vermelho (#ef4444)
- Temp. Retorno: Roxo (#8b5cf6)
- Vazão: Ciano (#06b6d4)

### Limiares Padrão
Valores sugeridos (podem ser alterados):
- Energia: 50 kWh
- Gás: 5 m³
- Temp. Ida: 80°C
- Temp. Retorno: 60°C
- Vazão: 15 L/min

---

## 📱 Responsividade

O gráfico se adapta a diferentes tamanhos de tela:
- **Desktop**: Visualização completa com todos os controles
- **Tablet**: Layout otimizado, controles empilhados
- **Mobile**: Scroll horizontal, controles simplificados

---

## 🔄 Atualizações Automáticas

### Dashboard
- Dados: A cada 5 segundos
- Alertas: A cada 10 segundos
- Estatísticas: A cada 30 segundos

### Histórico
- Dados: Sob demanda
- Alertas: A cada 30 segundos

---

## 🎓 Exemplos Práticos

### Exemplo 1: Correlação Temperatura x Consumo
```
1. Ative "Energia Térmica" e "Temperatura de Ida"
2. Observe que quando temperatura cai, energia aumenta
3. Use zoom para ver detalhes de um período específico
4. Configure limiar de temperatura para monitoramento
```

### Exemplo 2: Investigação de Alerta
```
1. Veja marcador vermelho ⚠ no gráfico
2. Clique e arraste na barra inferior para ampliar
3. Passe mouse sobre o ponto para ver valores exatos
4. Ative outras métricas para entender contexto
```

### Exemplo 3: Comparação Semanal
```
1. Selecione período "Últimos 7 dias"
2. Ative "Comparar com período anterior"
3. Linhas tracejadas mostram semana anterior
4. Identifique mudanças de padrão
```

---

## 🎉 Pronto para Usar!

Todas as funcionalidades estão disponíveis nas páginas:
- **Dashboard**: Monitoramento em tempo real
- **Histórico**: Análise de tendências

Explore as funcionalidades e descubra insights valiosos sobre seu sistema! 📊✨
