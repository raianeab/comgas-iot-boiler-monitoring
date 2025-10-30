# 🤖 Chatbot RAG - Análise de Consumo de Gás

Chatbot inteligente que responde perguntas sobre consumo de gás e energia térmica usando RAG (Retrieval-Augmented Generation) com Google Gemini 2.0 Flash.

## 🎯 Funcionalidades

- ✅ Responde perguntas em linguagem natural
- ✅ Busca dados reais do PostgreSQL
- ✅ Análise de consumo (energia, gás, temperatura, vazão)
- ✅ Histórico de alertas
- ✅ Sugestões de perguntas
- ✅ Autenticação JWT

## 🛠️ Tecnologias

- **Backend**: Node.js + TypeScript + Express
- **IA**: Google Gemini 2.0 Flash (gratuito)
- **Banco**: PostgreSQL (Supabase)
- **Autenticação**: JWT

## 📦 Instalação

```bash
# Instalar dependências
npm install

# Configurar .env
GOOGLE_API_KEY=sua_chave_aqui

# Compilar
npm run build

# Iniciar
npm start
```

## 🔑 Obter Chave do Gemini

1. Acesse: https://aistudio.google.com/app/apikey
2. Faça login com sua conta Google
3. Clique em "Create API Key"
4. Copie e cole no `.env`

## 🧪 Testar

```bash
node test-chatbot.js
```

## 📡 Endpoints

### Health Check
```
GET /api/chatbot/health
Headers: Authorization: Bearer {token}
```

### Sugestões
```
GET /api/chatbot/suggestions
Headers: Authorization: Bearer {token}
```

### Enviar Mensagem
```
POST /api/chatbot/message
Headers: Authorization: Bearer {token}
Body: { "message": "Qual foi meu consumo esta semana?" }
```

## 💬 Exemplos de Perguntas

- "Qual foi meu consumo de energia nos últimos 7 dias?"
- "Mostre os alertas recentes"
- "Qual a temperatura média esta semana?"
- "Quanto gás consumi no último mês?"
- "Qual foi o pico de consumo?"
- "Como está meu consumo hoje?"

## 📊 Arquitetura RAG

```
Usuário → Pergunta
    ↓
Backend detecta período e contexto
    ↓
Busca dados no PostgreSQL
    ↓
Monta contexto com dados reais
    ↓
Envia para Gemini com prompt
    ↓
Gemini analisa e responde
    ↓
Resposta em português para usuário
```

## 📁 Estrutura

```
src/
├── services/
│   ├── dataRetriever.ts      # Busca dados no PostgreSQL
│   └── chatbotService.ts     # Integração com Gemini
├── controllers/
│   └── chatbotController.ts  # Lógica HTTP
└── routes/
    └── chatbotRoutes.ts      # Endpoints
```

## 🔒 Segurança

- ✅ Autenticação JWT obrigatória
- ✅ Dados filtrados por usuário
- ✅ Validação de entrada
- ✅ Rate limiting recomendado

## 💰 Custos

**Gemini 2.0 Flash**: GRATUITO
- 15 requisições/minuto
- 1 milhão tokens/dia
- Perfeito para desenvolvimento e produção

## 🚀 Próximos Passos

1. ✅ Back-end implementado
2. ⏳ Front-end (Fase 3)
3. ⏳ Histórico de conversas
4. ⏳ Gráficos inline
5. ⏳ Exportar conversas

## 📝 Notas

- O chatbot só responde com dados se houver leituras no banco
- Respostas são limitadas a 200 palavras
- Suporta períodos: hoje, ontem, 7 dias, 30 dias
- Detecta automaticamente o contexto da pergunta

---

**Status**: ✅ Funcionando  
**Versão**: 1.0.0  
**Última atualização**: 2025-10-30
