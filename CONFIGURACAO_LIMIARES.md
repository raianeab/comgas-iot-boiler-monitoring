# ⚙️ Configuração de Limiares - Guia Completo

## 🎯 O que são Limiares?

Limiares são valores de referência que você define para cada métrica. Quando exibidos no gráfico, aparecem como linhas horizontais tracejadas, facilitando a identificação de valores que excedem ou ficam abaixo dos limites estabelecidos.

---

## ✅ Correção Implementada

### Problema Anterior
- ❌ Input com `step="0.01"` limitava valores mínimos
- ❌ Não era possível inserir valores como 0.001 ou 0.0005
- ❌ Especialmente problemático para gás (m³) que tem valores pequenos

### Solução Aplicada
- ✅ Input com `step="any"` aceita qualquer precisão
- ✅ `min="0"` permite valores positivos muito pequenos
- ✅ Placeholder "Ex: 0.001" orienta o usuário
- ✅ Valores padrão ajustados para cada métrica

---

## 📊 Valores Padrão Sugeridos

### Energia Térmica (kWh)
- **Padrão:** 50 kWh
- **Faixa típica:** 10 - 100 kWh
- **Exemplos:**
  - Alerta baixo: 20 kWh
  - Alerta médio: 50 kWh
  - Alerta alto: 80 kWh

### Gás Estimado (m³)
- **Padrão:** 0.005 m³
- **Faixa típica:** 0.001 - 0.01 m³
- **Exemplos:**
  - Consumo mínimo: 0.001 m³
  - Consumo normal: 0.005 m³
  - Consumo elevado: 0.01 m³

### Temperatura de Ida (°C)
- **Padrão:** 80°C
- **Faixa típica:** 60 - 90°C
- **Exemplos:**
  - Temperatura baixa: 60°C
  - Temperatura ideal: 75°C
  - Temperatura alta: 85°C

### Temperatura de Retorno (°C)
- **Padrão:** 60°C
- **Faixa típica:** 40 - 70°C
- **Exemplos:**
  - Retorno baixo: 45°C
  - Retorno normal: 60°C
  - Retorno alto: 70°C

### Vazão (L/min)
- **Padrão:** 15 L/min
- **Faixa típica:** 5 - 25 L/min
- **Exemplos:**
  - Vazão baixa: 8 L/min
  - Vazão normal: 15 L/min
  - Vazão alta: 22 L/min

---

## 🔧 Como Configurar

### Passo 1: Abrir Configuração
1. Acesse Dashboard ou Histórico
2. Clique no botão **"Limiares"** no canto superior direito do gráfico

### Passo 2: Configurar Valores
1. Veja a lista de métricas selecionadas
2. Digite o valor desejado para cada métrica
3. Use valores decimais quando necessário:
   - ✅ `0.001` (válido)
   - ✅ `0.0005` (válido)
   - ✅ `50.5` (válido)
   - ✅ `80.25` (válido)

### Passo 3: Exibir no Gráfico
1. Marque a opção **"Exibir"** no topo do popover
2. Linhas tracejadas aparecerão no gráfico
3. Cada linha tem a cor da métrica correspondente
4. Labels identificam cada limiar

### Passo 4: Ajustar Conforme Necessário
- Valores são salvos enquanto a página está aberta
- Altere a qualquer momento
- Desmarque "Exibir" para ocultar temporariamente

---

## 💡 Casos de Uso

### 1. Monitoramento de Consumo Excessivo
```
Objetivo: Alertar quando consumo de energia ultrapassar 60 kWh

Configuração:
- Métrica: Energia Térmica
- Limiar: 60
- Resultado: Linha vermelha em 60 kWh no gráfico
```

### 2. Controle de Temperatura
```
Objetivo: Garantir que temperatura de ida não exceda 85°C

Configuração:
- Métrica: Temperatura de Ida
- Limiar: 85
- Resultado: Linha vermelha em 85°C no gráfico
```

### 3. Detecção de Vazão Anormal
```
Objetivo: Identificar quando vazão cair abaixo de 10 L/min

Configuração:
- Métrica: Vazão
- Limiar: 10
- Resultado: Linha azul em 10 L/min no gráfico
```

### 4. Monitoramento de Gás
```
Objetivo: Alertar quando consumo de gás ultrapassar 0.008 m³

Configuração:
- Métrica: Gás Estimado
- Limiar: 0.008
- Resultado: Linha laranja em 0.008 m³ no gráfico
```

---

## 🎨 Visualização no Gráfico

### Aparência das Linhas
- **Estilo:** Tracejado (5px traço, 5px espaço)
- **Espessura:** 2px
- **Cor:** Mesma cor da métrica
- **Label:** Nome da métrica + "Limite"

### Exemplo Visual
```
100 ┤                                    ╱╲
 90 ┤                                  ╱    ╲
 80 ┤ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  ← Limite Temp. Ida
 70 ┤                              ╱            ╲
 60 ┤ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  ← Limite Temp. Retorno
 50 ┤                          ╱                  ╲
    └────────────────────────────────────────────────
```

---

## 🔄 Múltiplos Limiares

Você pode configurar limiares para todas as métricas simultaneamente:

### Exemplo: Monitoramento Completo
```
✓ Energia: 50 kWh
✓ Gás: 0.005 m³
✓ Temp. Ida: 80°C
✓ Temp. Retorno: 60°C
✓ Vazão: 15 L/min
```

**Resultado:** 5 linhas de referência no gráfico, cada uma com sua cor.

---

## 📱 Responsividade

### Desktop
- Labels completos nas linhas
- Popover com largura confortável (320px)
- Todos os controles visíveis

### Mobile
- Labels abreviados
- Popover adaptado à tela
- Scroll se necessário

---

## ⚡ Performance

### Otimizações
- Renderização eficiente com Recharts
- Apenas métricas selecionadas mostram limiares
- Toggle "Exibir" permite ocultar sem perder valores
- Sem impacto na performance do gráfico

---

## 🎓 Dicas Avançadas

### 1. Limiares Dinâmicos
Configure diferentes valores para diferentes análises:
- **Análise diária:** Limiares mais sensíveis
- **Análise semanal:** Limiares médios
- **Análise mensal:** Limiares de tendência

### 2. Combinação com Zoom
1. Configure limiares
2. Use zoom para focar em período específico
3. Veja claramente quando valores excedem limites

### 3. Análise de Correlação
1. Ative múltiplas métricas
2. Configure limiares para cada uma
3. Identifique quando múltiplos limites são ultrapassados simultaneamente

### 4. Comparação com Alertas
1. Configure limiares visuais
2. Compare com marcadores de alertas (⚠)
3. Valide se alertas correspondem a valores fora dos limites

---

## 🐛 Solução de Problemas

### Não consigo inserir valores decimais
- ✅ **Solução:** Use ponto (.) como separador decimal
- ❌ Errado: `0,005`
- ✅ Correto: `0.005`

### Linha não aparece no gráfico
- Verifique se "Exibir" está marcado
- Confirme se a métrica está selecionada
- Verifique se o valor está dentro da escala do gráfico

### Valor muito pequeno não é aceito
- ✅ **Corrigido:** Agora aceita qualquer valor > 0
- Exemplos válidos: `0.0001`, `0.00005`, `0.000001`

### Limiar não salva
- Limiares são mantidos durante a sessão
- Ao recarregar a página, voltam aos valores padrão
- Isso é intencional para evitar configurações persistentes indesejadas

---

## 🎯 Melhores Práticas

### 1. Comece com Valores Padrão
- Use os valores sugeridos como ponto de partida
- Ajuste baseado no comportamento real do sistema

### 2. Monitore e Ajuste
- Observe o gráfico por alguns dias
- Identifique valores típicos
- Ajuste limiares para refletir a realidade

### 3. Use Múltiplos Limiares
- Configure para todas as métricas críticas
- Crie uma "zona de conforto" visual
- Identifique rapidamente anomalias

### 4. Combine com Outras Funcionalidades
- Use com zoom para análise detalhada
- Compare com período anterior
- Correlacione com alertas do sistema

---

## 🎉 Resultado

Com os limiares configurados corretamente, você terá:
- ✅ Referências visuais claras no gráfico
- ✅ Identificação rápida de valores anormais
- ✅ Contexto para tomada de decisão
- ✅ Monitoramento proativo do sistema
- ✅ Suporte para valores muito pequenos (como gás)

**Agora você pode configurar limiares com qualquer precisão necessária!** ⚙️✨
