import { useEffect, useRef, useState } from 'react';
import { X, Trash2, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { VoiceInterface } from './VoiceInterface';
import { useChatbot } from '@/hooks/useChatbot';

interface ChatWindowProps {
  onClose: () => void;
}

export function ChatWindow({ onClose }: ChatWindowProps) {
  const { messages, isLoading, error, sendMessage, clearMessages, getSuggestions } = useChatbot();
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showVoiceInterface, setShowVoiceInterface] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  console.log('ChatWindow render - showVoiceInterface:', showVoiceInterface);

  const handleVoiceTranscript = async (text: string) => {
    setShowVoiceInterface(false);
    await sendMessage(text);
    
    // Aguardar resposta e reproduzir com TTS
    setTimeout(async () => {
      if (messages.length > 0) {
        const lastMessage = messages[messages.length - 1];
        if (lastMessage.role === 'assistant') {
          await speakResponse(lastMessage.content);
        }
      }
    }, 2000);
  };

  const speakResponse = async (text: string) => {
    try {
      setIsSpeaking(true);
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      
      const response = await fetch(`${API_URL}/api/gemini-tts/generate-speech`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) throw new Error('Erro ao gerar áudio');

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);

      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        setIsSpeaking(false);
      };

      audio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        setIsSpeaking(false);
      };

      await audio.play();
    } catch (error) {
      console.error('Erro TTS:', error);
      setIsSpeaking(false);
    }
  };

  // Carregar sugestões ao abrir
  useEffect(() => {
    getSuggestions().then(setSuggestions);
  }, [getSuggestions]);

  // Auto-scroll para última mensagem
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSuggestionClick = (suggestion: string) => {
    sendMessage(suggestion);
  };

  return (
    <Card className="fixed bottom-4 right-4 w-[400px] h-[600px] shadow-2xl flex flex-col z-50">
      {/* Header */}
      <CardHeader className="flex-shrink-0 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <CardTitle className="text-lg">Assistente IA</CardTitle>
              <p className="text-xs text-muted-foreground">
                Análise de Consumo
              </p>
            </div>
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={clearMessages}
              disabled={messages.length === 0}
              title="Limpar conversa"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {/* Messages */}
      <CardContent className="flex-1 overflow-hidden p-0">
        <ScrollArea className="h-full p-4" ref={scrollRef}>
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center p-4">
              <Sparkles className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="font-semibold mb-2">Como posso ajudar?</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Faça perguntas sobre seu consumo de gás e energia
              </p>

              {/* Sugestões */}
              {suggestions.length > 0 && (
                <div className="space-y-2 w-full">
                  <p className="text-xs text-muted-foreground mb-2">
                    Sugestões:
                  </p>
                  {suggestions.slice(0, 3).map((suggestion, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="cursor-pointer hover:bg-accent w-full justify-start text-left py-2 px-3"
                      onClick={() => handleSuggestionClick(suggestion)}
                    >
                      {suggestion}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              role={message.role}
              content={message.content}
              timestamp={message.timestamp}
            />
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 text-muted-foreground mb-4">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Pensando...</span>
            </div>
          )}

          {error && (
            <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {/* Interface de Voz */}
          {showVoiceInterface && (
            <div className="mb-4">
              <VoiceInterface
                onClose={() => setShowVoiceInterface(false)}
                onTranscript={handleVoiceTranscript}
              />
            </div>
          )}
        </ScrollArea>
      </CardContent>

      {/* Input */}
      <div className="flex-shrink-0 border-t p-4">
        <ChatInput
          onSend={sendMessage}
          onVoiceClick={() => {
            console.log('onVoiceClick chamado no ChatWindow!');
            setShowVoiceInterface(true);
            console.log('showVoiceInterface setado para true');
          }}
          disabled={isLoading || isSpeaking}
          placeholder="Digite sua pergunta..."
        />
      </div>
    </Card>
  );
}
