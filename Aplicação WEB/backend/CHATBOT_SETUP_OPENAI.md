# 🤖 Setup do Chatbot com OpenAI

## 📋 Fase 1: Preparação do Ambiente - CONCLUÍDA ✅

### Dependências Instaladas:
```json
{
  "openai": "^4.x.x"
}
```

### Variáveis de Ambiente:
Adicione ao arquivo `.env`:
```env
OPENAI_API_KEY=sua_chave_aqui
```

### Como Obter a Chave da OpenAI:

1. Acesse: https://platform.openai.com/api-keys
2. Faça login ou crie uma conta
3. Clique em "Create new secret key"
4. Copie a chave (ela só aparece uma vez!)
5. Cole no arquivo `.env`

### Modelos Disponíveis:
- `gpt-4o-mini` - Rápido e econômico (recomendado)
- `gpt-4o` - Mais poderoso
- `gpt-3.5-turbo` - Mais barato

### Custos Aproximados (gpt-4o-mini):
- Input: $0.150 / 1M tokens
- Output: $0.600 / 1M tokens
- ~1000 perguntas = $0.50

---

## 🎯 Próximas Fases:

- **Fase 2**: Implementar serviços (dataRetriever + chatbotService)
- **Fase 3**: Criar controllers e rotas
- **Fase 4**: Testar integração
- **Fase 5**: Front-end

---

**Status**: ✅ Fase 1 Concluída
**Próximo**: Fase 2 - Implementação dos Serviços
