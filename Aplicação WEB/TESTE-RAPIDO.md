# ⚡ TESTE RÁPIDO - 5 MINUTOS

## 🎯 Objetivo
Verificar se os 3 problemas foram corrigidos em menos de 5 minutos.

---

## 🚀 PASSO 1: Iniciar o Backend (30 segundos)

```bash
cd "2025-2B-T16-IN04-G04/Aplicação WEB/backend"
npm run dev
```

Aguarde a mensagem: `✅ Servidor rodando na porta 3000`

---

## 🧪 PASSO 2: Executar Teste Automatizado (2 minutos)

Em outro terminal:

```bash
cd "2025-2B-T16-IN04-G04/Aplicação WEB/backend"
node test-problemas-especificos.js
```

**Resultado esperado:** Taxa de sucesso >95%

---

## 💬 PASSO 3: Teste Manual no Frontend (2 minutos)

Abra o chatbot e teste os 3 problemas:

### ✅ Teste 1: Eficiência 0,1
```
Digite: "coloque a eficiência em 0,1"
Esperado: ✅ Configuração atualizada e enviada ao dispositivo!
          📊 Eficiência: 0.1 (10%)
```

### ✅ Teste 2: Alarme entre 50 e 60
```
Digite: "crie um alarme para temperatura entre 50 e 60 graus"
Esperado: ✅ Alarme criado! ID: X
          📋 Temperatura de Ida fora do intervalo 50-60°C
```

### ✅ Teste 3: Salvar e enviar
```
Digite: "mude eficiência para 85%"
Esperado: ✅ Configuração atualizada e enviada ao dispositivo!
          📊 Eficiência: 0.85 (85%)
          📡 Enviado via MQTT
```

---

## ✅ CHECKLIST DE VERIFICAÇÃO

- [ ] Backend iniciou sem erros
- [ ] Testes automatizados passaram (>95%)
- [ ] Eficiência 0,1 salvou corretamente
- [ ] Alarme de intervalo criou corretamente
- [ ] Configuração foi enviada via MQTT

---

## 🎉 PRONTO!

Se todos os itens acima estão ✅, o sistema está funcionando perfeitamente!

---

## 🐛 Se algo falhou

1. **Backend não inicia:**
   - Verifique se o PostgreSQL está rodando
   - Verifique as variáveis de ambiente (.env)

2. **Testes falharam:**
   - Verifique os logs do servidor
   - Veja qual teste específico falhou
   - Consulte MELHORIAS-CHATBOT.md

3. **Frontend não responde:**
   - Verifique se o backend está rodando
   - Abra o console do navegador (F12)
   - Verifique a aba Network

---

## 📚 Documentação Completa

Para mais detalhes, consulte:
- **README-CHATBOT.md** - Visão geral
- **GUIA-RAPIDO-CHATBOT.md** - Guia de uso
- **MELHORIAS-CHATBOT.md** - Documentação técnica
- **RESUMO-MELHORIAS.txt** - Resumo executivo
