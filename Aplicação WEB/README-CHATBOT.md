# 🤖 CHATBOT INTELIGENTE - SISTEMA COMPLETO

## 📌 RESUMO DAS MELHORIAS

O chatbot foi **completamente reformulado** para resolver os 3 problemas principais:

### ❌ ANTES → ✅ AGORA

| Problema | Antes | Agora |
|----------|-------|-------|
| **Eficiência 0,1** | Salvava como 0 | ✅ Salva corretamente 0.1 |
| **Alarme entre 50-60** | Criava acima de 60 | ✅ Cria fora do intervalo 50-60 |
| **Salvar configuração** | Só mudava frontend | ✅ Salva no banco + envia MQTT |

---

## 🚀 COMO USAR

### 1️⃣ Iniciar o Backend
```bash
cd "2025-2B-T16-IN04-G04/Aplicação WEB/backend"
npm run dev
```

### 2️⃣ Testar os Problemas Específicos
```bash
node test-problemas-especificos.js
```

### 3️⃣ Testar Todos os Casos (100+)
```bash
node test-chatbot-completo.js
```

### 4️⃣ Usar no Frontend
Abra o chatbot na interface e converse naturalmente!

---

## 📚 DOCUMENTAÇÃO

### 📖 Arquivos Criados

1. **MELHORIAS-CHATBOT.md** - Documentação completa das melhorias
2. **GUIA-RAPIDO-CHATBOT.md** - Guia rápido de uso com exemplos
3. **test-chatbot-completo.js** - 100+ casos de teste
4. **test-problemas-especificos.js** - Testes dos 3 problemas específicos

### 🔧 Arquivos Modificados

1. **chatbotAgent.ts** - Sistema robusto de detecção de intenções
2. **chatbotActions.ts** - Integração MQTT para configurações

---

## 💡 EXEMPLOS RÁPIDOS

### Eficiência (Problema 1)
```
✅ "coloque a eficiência em 0,1"
✅ "mude eficiência para 0.85"
✅ "configure eficiência em 90%"
```

### Intervalo (Problema 2)
```
✅ "crie alarme para temperatura entre 50 e 60 graus"
✅ "adicione alarme temp de 45 a 55"
✅ "monitore temperatura no intervalo de 40 a 50"
```

### Salvar e Enviar (Problema 3)
```
✅ "mude eficiência para 0,75"
   → Salva no banco + Envia via MQTT
   
✅ "configure eficiência em 90% e intervalo de 30 segundos"
   → Salva ambos + Envia via MQTT
```

---

## 🎯 CENTENAS DE VARIAÇÕES SUPORTADAS

O chatbot agora entende **centenas de formas diferentes** de fazer a mesma pergunta:

### Criar Alarmes
- "crie um alarme..."
- "adicione um alarme..."
- "novo alarme..."
- "me avise quando..."
- "notifique se..."
- "alerte quando..."
- "monitore..."
- "fique de olho..."
- "observe..."

### Condições
- **Acima:** maior, acima, superior, passar, ultrapassar, exceder, subir
- **Abaixo:** menor, abaixo, inferior, cair, baixar, diminuir, reduzir
- **Intervalo:** entre X e Y, de X a Y, no intervalo, na faixa

### Configurações
- "mude..."
- "altere..."
- "configure..."
- "defina..."
- "ajuste..."
- "coloque..."
- "sete..."

---

## 🧪 TESTES AUTOMATIZADOS

### Teste Rápido (Problemas Específicos)
```bash
node test-problemas-especificos.js
```

**Testa:**
- ✅ 5 casos de eficiência decimal
- ✅ 5 casos de alarme de intervalo
- ✅ 4 casos de salvar/enviar
- ✅ 7 casos extremos

**Total:** 21 testes focados

### Teste Completo (Todas as Variações)
```bash
node test-chatbot-completo.js
```

**Testa:**
- ✅ 15 variações de alarmes acima
- ✅ 10 variações de alarmes abaixo
- ✅ 10 variações de intervalos
- ✅ 10 variações de outras métricas
- ✅ 10 variações de eficiência decimal
- ✅ 10 variações de eficiência %
- ✅ 10 variações de intervalo de leitura
- ✅ 5 variações de combinações
- ✅ 10 variações de listar/gerenciar

**Total:** 100+ testes

---

## 📊 MÉTRICAS SUPORTADAS

| Métrica | Palavras-chave | Exemplo |
|---------|----------------|---------|
| **Temp. Ida** | ida, entrada | "temperatura de ida acima de 80" |
| **Temp. Retorno** | retorno, volta, saída | "temperatura de retorno menor que 50" |
| **Vazão** | vazão, fluxo, litros | "vazão maior que 100" |
| **Energia** | energia, kwh, consumo | "energia diária acima de 500 kwh" |
| **Delta T** | delta, diferença, variação | "delta t maior que 15" |

---

## 🎨 SEVERIDADE DOS ALARMES

| Nível | Palavras-chave | Cor |
|-------|----------------|-----|
| **Crítico** | crítico, urgente, emergência, grave | 🔴 |
| **Alto** | alta, importante, prioritário | 🟠 |
| **Médio** | (padrão) | 🟡 |
| **Baixo** | baixa, leve, informativo | 🟢 |

---

## 🔍 COMO FUNCIONA

### 1. Detecção de Intenção
O sistema usa **padrões regex robustos** para identificar a ação:
- createAlarm
- updateConfig
- listAlarms
- toggleAlarm

### 2. Extração de Parâmetros
Análise inteligente com **priorização**:
1. **PRIORIDADE 1:** Intervalos (entre X e Y)
2. **PRIORIDADE 2:** Menor/Abaixo
3. **PRIORIDADE 3:** Maior/Acima
4. **PRIORIDADE 4:** Genérico

### 3. Execução da Ação
- Salva no banco de dados PostgreSQL
- Envia via MQTT para o dispositivo
- Retorna confirmação ao usuário

---

## 🐛 DEBUGGING

### Ver Logs do Servidor
Os logs mostram todo o processo:
```
🔍 Detectando intenção: coloque a eficiência em 0,1
✅ Detectado: updateConfig
📊 Eficiência (decimal): 0.1
📡 Configuração enviada via MQTT para dispositivo abc123
```

### Verificar Banco de Dados
```sql
-- Ver configurações
SELECT * FROM device_configs;

-- Ver alarmes
SELECT * FROM alert_rules;
```

### Verificar MQTT
Use um cliente MQTT para monitorar:
```bash
mosquitto_sub -t "comgas/prototype/+/config"
```

---

## ❓ FAQ

### P: O chatbot realmente executa as ações?
**R:** Sim! Ele é um agente autônomo que:
- Cria registros no banco
- Envia comandos via MQTT
- Confirma a execução

### P: Posso usar linguagem informal?
**R:** Sim! O sistema entende centenas de variações naturais.

### P: Como sei se a configuração foi enviada ao dispositivo?
**R:** A mensagem de sucesso confirma: "✅ Configuração atualizada e enviada ao dispositivo!"

### P: Posso criar múltiplos alarmes?
**R:** Sim! Crie quantos alarmes quiser.

### P: O que acontece se eu digitar algo errado?
**R:** O chatbot vai pedir esclarecimentos ou sugerir o formato correto.

---

## 🎯 PRÓXIMOS PASSOS

- [ ] Editar alarmes existentes
- [ ] Deletar alarmes
- [ ] Histórico de conversas no banco
- [ ] Gráficos de métricas
- [ ] Comandos de voz
- [ ] Notificações push

---

## 📞 SUPORTE

Se encontrar algum problema:
1. Verifique os logs do servidor
2. Execute os testes automatizados
3. Consulte a documentação completa

---

## ✅ CHECKLIST DE VERIFICAÇÃO

Antes de usar, certifique-se:
- [ ] Backend rodando (`npm run dev`)
- [ ] Banco de dados conectado
- [ ] MQTT broker ativo
- [ ] Frontend acessível

---

**Desenvolvido com ❤️ para melhor experiência do usuário**

*Última atualização: 30/10/2025*
