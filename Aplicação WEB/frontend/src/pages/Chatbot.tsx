import { useEffect, useRef, useState } from 'react';
import { Trash2, Loader2, Sparkles, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { ChatMessage } from '@/components/chatbot/ChatMessage';
import { ChartMessage } from '@/components/chatbot/ChartMessage';
import { ChatInput } from '@/components/chatbot/ChatInput';
import { VoiceInterface } from '@/components/chatbot/VoiceInterface';
import { useChatbot } from '@/hooks/useChatbot';

export default function Chatbot() {
  const { messages, isLoading, error, sendMessage, clearMessages, getSuggestions } = useChatbot();
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showVoiceInterface, setShowVoiceInterface] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleVoiceTranscript = async (text: string): Promise<string> => {
    console.log('========================================');
    console.log('📨 ENVIANDO PARA API (MODO VOZ):', text);
    console.log('========================================');
    
    const response = await sendMessage(text, true); // true = isVoiceMode
    
    console.log('========================================');
    console.log('✅ RESPOSTA DA IA RECEBIDA:');
    console.log(response);
    console.log('========================================');
    
    return response;
  };



  const exportConversation = () => {
    const text = messages
      .map((msg) => {
        const time = msg.timestamp.toLocaleString('pt-BR');
        const role = msg.role === 'user' ? 'Você' : 'Assistente';
        return `[${time}] ${role}:\n${msg.content}\n`;
      })
      .join('\n---\n\n');

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `conversa-chatbot-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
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
    <div className="min-h-[calc(100vh-8rem)] flex flex-col overflow-x-hidden">
      <Card className="flex-1 flex flex-col shadow-lg">
        {/* Header */}
        <CardHeader className="flex-shrink-0 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <CardTitle className="text-xl">Assistente IA</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Análise inteligente de consumo de gás
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={exportConversation}
                disabled={messages.length === 0}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Exportar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={clearMessages}
                disabled={messages.length === 0}
                className="gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Limpar
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* Messages Area */}
        <CardContent className="flex-1 overflow-hidden p-0">
          <ScrollArea className="h-full p-6" ref={scrollRef}>
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center max-w-2xl mx-auto">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                  <Sparkles className="w-10 h-10 text-primary" />
                </div>
                <h2 className="text-2xl font-bold mb-3">Como posso ajudar você hoje?</h2>
                <p className="text-muted-foreground mb-8">
                  Faça perguntas sobre consumo de gás, alertas, temperaturas e análises comparativas
                </p>

                {/* Sugestões */}
                {suggestions.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                    {suggestions.map((suggestion, index) => (
                      <Badge
                        key={index}
                        variant="outline"
                        className="cursor-pointer hover:bg-accent hover:border-primary transition-colors p-4 text-left justify-start h-auto whitespace-normal"
                        onClick={() => handleSuggestionClick(suggestion)}
                      >
                        <span className="text-sm">{suggestion}</span>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="max-w-4xl mx-auto space-y-6">
              {messages.map((message) => {
                // Renderizar gráfico se houver chartData
                if (message.chartData && message.chartData.type === 'chart') {
                  return (
                    <ChartMessage
                      key={message.id}
                      chartData={message.chartData}
                      timestamp={message.timestamp}
                    />
                  );
                }
                
                // Renderizar mensagem normal
                return (
                  <ChatMessage
                    key={message.id}
                    role={message.role}
                    content={message.content}
                    timestamp={message.timestamp}
                  />
                );
              })}

              {isLoading && (
                <div className="flex gap-3 mb-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-slate-700 dark:text-slate-200 animate-pulse" />
                  </div>
                  <div className="flex flex-col items-start">
                    <div className="rounded-lg px-4 py-3 bg-card dark:bg-slate-800 border border-border dark:border-slate-700">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-slate-400 dark:bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 bg-slate-400 dark:bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 bg-slate-400 dark:bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground mt-1">
                      Analisando dados...
                    </span>
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-destructive/10 text-destructive p-4 rounded-lg border border-destructive/20">
                  <p className="font-semibold mb-1">Erro ao processar mensagem</p>
                  <p className="text-sm">{error}</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>

        {/* Input Area */}
        <div className="flex-shrink-0 border-t p-6 bg-muted/30">
          <div className="max-w-4xl mx-auto">
            {showVoiceInterface && (
              <div className="mb-4">
                <VoiceInterface
                  onClose={() => setShowVoiceInterface(false)}
                  onTranscript={handleVoiceTranscript}
                />
              </div>
            )}
            <ChatInput
              onSend={sendMessage}
              onVoiceClick={() => setShowVoiceInterface(true)}
              disabled={isLoading}
              placeholder="Digite sua pergunta sobre consumo de gás..."
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
