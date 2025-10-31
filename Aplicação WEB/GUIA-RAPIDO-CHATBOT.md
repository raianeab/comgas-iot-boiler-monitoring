# 🤖 GUIA RÁPIDO - CHATBOT INTELIGENTE

## 🎯 O que o chatbot faz agora?

O chatbot é um **agente autônomo** que executa ações reais no sistema:

1. ✅ **Cria alarmes** no banco de dados
2. ✅ **Configura dispositivos** via MQTT
3. ✅ **Lista e gerencia** alarmes existentes
4. ✅ **Entende linguagem natural** (centenas de variações)

---

## 🚀 EXEMPLOS PRÁTICOS

### 💡 Configurar Eficiência

**Problema anterior:** "coloque eficiência em 0,1" → colocava 0

**Agora funciona:**
```
✅ "coloque a eficiência em 0,1"
✅ "mude eficiência para 0.85"
✅ "configure eficiência em 90%"
✅ "eficiência para 75%"
✅ "ajuste eficiência para 0,5"
```

**O que acontece:**
1. Salva no banco de dados
2. Envia via MQTT para o dispositivo
3. Confirma a operação

---

### 🌡️ Criar Alarme de Intervalo

**Problema anterior:** "entre 50 e 60" → criava acima de 60

**Agora funciona:**
```
✅ "crie alarme para temperatura entre 50 e 60 graus"
✅ "adicione alarme temp de 45 a 55"
✅ "monitore temperatura no intervalo de 40 a 50"
✅ "me avise se temp sair da faixa 50 e 60"
```

**Resultado:**
```
✅ Alarme criado! ID: 5
📋 Temperatura de Ida fora do intervalo 50-60°C
```

---

### 📈 Criar Alarme Acima

```
✅ "crie alarme temperatura acima de 80 graus"
✅ "me avise quando passar de 85"
✅ "notifique se temp maior que 90"
✅ "alerte quando ultrapassar 75 graus"
```

---

### 📉 Criar Alarme Abaixo

```
✅ "crie alarme temperatura menor que 50"
✅ "me avise se cair abaixo de 45"
✅ "notifique quando diminuir para menos de 40"
✅ "alerte se ficar inferior a 35"
```

---

### ⏱️ Configurar Intervalo de Leitura

```
✅ "mude intervalo para 30 segundos"
✅ "configure intervalo de 45 segundos"
✅ "ler a cada 60 segundos"
✅ "frequência de 20 segundos"
```

---

### 🔄 Múltiplas Configurações

```
✅ "mude eficiência para 0,85 e intervalo para 30 segundos"
✅ "configure eficiência em 90% e intervalo de 45 segundos"
```

---

### 📋 Listar Alarmes

```
✅ "liste os alarmes"
✅ "mostre os alarmes"
✅ "quais são os alarmes"
✅ "ver alertas"
```

---

## 🎨 OUTRAS MÉTRICAS SUPORTADAS

### Temperatura de Retorno
```
✅ "crie alarme temperatura de retorno acima de 70"
✅ "monitore temp de retorno menor que 50"
```

### Vazão
```
✅ "adicione alarme vazão maior que 100"
✅ "alerte se fluxo passar de 150 litros"
```

### Energia
```
✅ "configure alarme energia diária maior que 500 kwh"
✅ "me avise se consumo ultrapassar 600 kwh"
```

### Delta T
```
✅ "notifique quando delta t maior que 15"
✅ "alerte diferença de temperatura acima de 20"
```

---

## 🎯 SEVERIDADE DOS ALARMES

Você pode especificar a importância:

```
✅ "crie alarme CRÍTICO para temp acima de 95"
✅ "adicione alarme de ALTA prioridade para temp maior que 90"
✅ "alarme de BAIXA severidade temperatura acima de 70"
```

**Níveis:**
- 🔴 **Crítico** - Urgente, emergência, grave, sério
- 🟠 **Alto** - Alta prioridade, importante, relevante
- 🟡 **Médio** - Padrão (se não especificar)
- 🟢 **Baixo** - Baixa prioridade, leve, informativo

---

## 💬 DICAS DE USO

### ✅ Funciona com ou sem acentos
```
"eficiência" = "eficiencia"
"vazão" = "vazao"
"diferença" = "diferenca"
```

### ✅ Aceita vírgula ou ponto
```
"0,1" = "0.1"
"0,85" = "0.85"
```

### ✅ Porcentagem automática
```
"85%" → 0.85
"90" → 0.90 (se for maior que 1)
"0,9" → 0.9 (mantém decimal)
```

### ✅ Linguagem natural
```
"me avise quando..."
"notifique se..."
"quero saber quando..."
"fique de olho em..."
```

---

## 🧪 TESTAR O SISTEMA

### 1. Teste Manual (Frontend)
1. Abra o chatbot na interface
2. Digite qualquer comando acima
3. Veja a execução em tempo real

### 2. Teste Automatizado (100+ casos)
```bash
cd "2025-2B-T16-IN04-G04/Aplicação WEB/backend"
node test-chatbot-completo.js
```

---

## 📊 ESTATÍSTICAS

- **100+ variações** de perguntas suportadas
- **9 categorias** de comandos
- **4 métricas** diferentes (temp ida, retorno, vazão, energia, delta)
- **3 tipos** de condições (maior, menor, intervalo)
- **4 níveis** de severidade

---

## ❓ PERGUNTAS FREQUENTES

### P: O chatbot salva as configurações?
**R:** Sim! Toda configuração é salva no banco E enviada via MQTT para o dispositivo.

### P: Posso usar linguagem informal?
**R:** Sim! O chatbot entende centenas de variações naturais.

### P: Como sei se funcionou?
**R:** O chatbot sempre confirma a ação com mensagem de sucesso ✅

### P: Posso criar múltiplos alarmes?
**R:** Sim! Crie quantos alarmes quiser, cada um com suas condições.

### P: Como editar um alarme?
**R:** Atualmente, liste os alarmes e crie um novo. Edição em desenvolvimento.

---

## 🎉 PRONTO PARA USAR!

Agora você pode conversar naturalmente com o chatbot e ele vai executar as ações corretamente!

**Experimente:** "coloque a eficiência em 0,1 e crie um alarme para temperatura entre 50 e 60 graus"
