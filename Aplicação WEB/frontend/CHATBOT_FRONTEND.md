# 🎨 Chatbot Front-end

Interface moderna e responsiva para o chatbot de análise de consumo.

## ✅ Componentes Criados

### 1. **Hook Customizado**
- `useChatbot.ts` - Gerencia estado e comunicação com API

### 2. **Componentes UI**
- `Chatbot.tsx` - Wrapper principal
- `ChatWindow.tsx` - Janela do chat
- `ChatMessage.tsx` - Mensagem individual
- `ChatInput.tsx` - Input de texto
- `ChatButton.tsx` - Botão flutuante

## 🎯 Funcionalidades

- ✅ Janela de chat flutuante
- ✅ Botão de abrir/fechar
- ✅ Histórico de mensagens
- ✅ Indicador de "digitando..."
- ✅ Sugestões de perguntas
- ✅ Auto-scroll para última mensagem
- ✅ Limpar conversa
- ✅ Tratamento de erros
- ✅ Design responsivo
- ✅ Tema dark/light

## 🎨 Design

### Cores:
- **Usuário**: Cor primária do tema
- **Assistente**: Cor muted
- **Ícones**: Bot (assistente) e User (usuário)

### Layout:
- **Posição**: Canto inferior direito
- **Tamanho**: 400x600px
- **Z-index**: 50 (janela), 40 (botão)

## 🚀 Como Usar

O chatbot está integrado no `MainLayout` e aparece automaticamente em todas as páginas autenticadas.

### Abrir o Chat:
1. Clique no botão flutuante (ícone de mensagem)
2. A janela do chat abre

### Enviar Mensagem:
1. Digite sua pergunta
2. Pressione Enter ou clique no botão enviar
3. Aguarde a resposta do Gemini

### Sugestões:
- Clique em uma sugestão para enviar automaticamente

### Limpar:
- Clique no ícone de lixeira para limpar o histórico

## 📱 Responsividade

- **Desktop**: Janela 400x600px
- **Mobile**: Janela adaptada (pode ser melhorada)

## 🔧 Configuração

### Variável de Ambiente:
```env
VITE_API_URL=http://localhost:3000
```

### Token JWT:
O hook busca automaticamente do `localStorage`:
```javascript
const token = localStorage.getItem('token');
```

## 🎨 Personalização

### Mudar Posição:
Edite `ChatWindow.tsx` e `ChatButton.tsx`:
```tsx
className="fixed bottom-4 right-4"
// Para esquerda:
className="fixed bottom-4 left-4"
```

### Mudar Tamanho:
Edite `ChatWindow.tsx`:
```tsx
className="w-[400px] h-[600px]"
// Maior:
className="w-[500px] h-[700px]"
```

### Mudar Cores:
As cores seguem o tema do Shadcn/UI automaticamente.

## 🧪 Testar

1. Inicie o backend:
```bash
cd backend
npm start
```

2. Inicie o frontend:
```bash
cd frontend
npm run dev
```

3. Faça login na aplicação
4. Clique no botão do chatbot
5. Faça uma pergunta!

## 📊 Fluxo de Dados

```
Usuário digita → useChatbot.sendMessage()
    ↓
Adiciona mensagem do usuário ao estado
    ↓
Faz POST /api/chatbot/message
    ↓
Recebe resposta do Gemini
    ↓
Adiciona resposta ao estado
    ↓
UI atualiza automaticamente
```

## 🎯 Próximas Melhorias

- [ ] Persistência de conversas
- [ ] Histórico de conversas antigas
- [ ] Markdown nas respostas
- [ ] Copiar resposta
- [ ] Compartilhar conversa
- [ ] Modo fullscreen
- [ ] Notificações
- [ ] Áudio (text-to-speech)

---

**Status**: ✅ Funcionando  
**Versão**: 1.0.0  
**Última atualização**: 2025-10-30
