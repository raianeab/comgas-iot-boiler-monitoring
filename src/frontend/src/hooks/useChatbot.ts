/**
 * Hook para Gerenciamento do Chatbot
 * 
 * Gerencia estado e persistência de mensagens do chatbot.
 * Implementa:
 * - Persistência de mensagens em localStorage
 * - Cache de sugestões (30 minutos)
 * - Suporte a gráficos nas respostas
 * - Gerenciamento de loading/error states
 */

import { useState, useCallback, useEffect } from 'react';

/**
 * Interface para mensagens do chat
 * 
 * Mensagens podem conter dados de gráfico se o chatbot
 * detectar que o usuário quer visualizar dados.
 */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  chartData?: any; // Dados do gráfico, se houver
}

const STORAGE_KEY = 'chatbot_messages';
const SUGGESTIONS_CACHE_KEY = 'chatbot_suggestions';
const CACHE_DURATION = 1000 * 60 * 30; // 30 minutos

/**
 * Carrega mensagens salvas do localStorage
 * 
 * Restaura histórico de conversa ao recarregar página.
 * Converte timestamps de string para Date objects.
 */
function loadMessages(): ChatMessage[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return parsed.map((msg: any) => ({
        ...msg,
        timestamp: new Date(msg.timestamp),
      }));
    }
  } catch (error) {
    console.error('Erro ao carregar mensagens:', error);
  }
  return [];
}

/**
 * Salva mensagens no localStorage
 * 
 * Persiste histórico de conversa para manter contexto
 * entre sessões do usuário.
 */
function saveMessages(messages: ChatMessage[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch (error) {
    console.error('Erro ao salvar mensagens:', error);
  }
}

/**
 * Hook principal do chatbot
 * 
 * Gerencia estado de mensagens, loading e erros.
 * Persiste mensagens automaticamente quando mudam.
 * 
 * @returns Objeto com mensagens, estados e funções do chatbot
 */
export function useChatbot() {
  const [messages, setMessages] = useState<ChatMessage[]>(loadMessages);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Persistir mensagens automaticamente
   * 
   * Salva mensagens no localStorage sempre que o array mudar,
   * mantendo histórico sincronizado.
   */
  useEffect(() => {
    saveMessages(messages);
  }, [messages]);

  /**
   * Envia mensagem ao chatbot
   * 
   * Processo:
   * 1. Adiciona mensagem do usuário ao estado
   * 2. Envia requisição ao backend
   * 3. Processa resposta (texto ou gráfico)
   * 4. Adiciona resposta do assistente
   * 
   * @param content - Texto da mensagem
   * @param isVoiceMode - Se mensagem veio de entrada de voz
   * @returns Resposta do chatbot
   */
  const sendMessage = useCallback(async (content: string, isVoiceMode: boolean = false): Promise<string> => {
    if (!content.trim()) return '';

    // Adicionar mensagem do usuário
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

      const response = await fetch(`${API_URL}/api/chatbot/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ message: content, isVoiceMode }),
      });

      if (!response.ok) {
        throw new Error('Erro ao enviar mensagem');
      }

      const data = await response.json();

      // Verificar se é um gráfico
      const isChart = data.type === 'chart';
      const responseText = isChart ? data.message : data.reply;

      // Adicionar resposta do assistente
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseText,
        timestamp: new Date(),
        chartData: isChart ? data : undefined,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      
      // Retornar a resposta
      return responseText;
    } catch (err) {
      const errorMsg = 'Erro ao processar sua mensagem. Tente novamente.';
      setError(errorMsg);
      console.error('Erro no chatbot:', err);
      return errorMsg;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Limpa todas as mensagens do chat
   * 
   * Remove histórico de conversa e reseta estado de erro.
   * Útil para iniciar nova conversa.
   */
  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  /**
   * Obtém sugestões de perguntas
   * 
   * Busca sugestões do backend com cache de 30 minutos.
   * Se cache estiver válido, retorna sugestões sem fazer requisição.
   * 
   * @returns Array de sugestões de perguntas
   */
  const getSuggestions = useCallback(async (): Promise<string[]> => {
    try {
      // Verificar cache
      const cached = localStorage.getItem(SUGGESTIONS_CACHE_KEY);
      if (cached) {
        const { suggestions, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < CACHE_DURATION) {
          return suggestions;
        }
      }

      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

      const response = await fetch(`${API_URL}/api/chatbot/suggestions`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Erro ao buscar sugestões');
      }

      const data = await response.json();
      const suggestions = data.suggestions || [];

      // Salvar no cache
      localStorage.setItem(
        SUGGESTIONS_CACHE_KEY,
        JSON.stringify({ suggestions, timestamp: Date.now() })
      );

      return suggestions;
    } catch (err) {
      console.error('Erro ao buscar sugestões:', err);
      return [];
    }
  }, []);

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    clearMessages,
    getSuggestions,
  };
}
