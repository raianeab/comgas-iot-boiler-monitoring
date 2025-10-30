import { useState } from 'react';
import { Bot, User, Copy, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './markdown-styles.css';

interface ChatMessageProps {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export function ChatMessage({ role, content, timestamp }: ChatMessageProps) {
  const isUser = role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={cn(
        'flex gap-3 mb-4',
        isUser ? 'flex-row-reverse' : 'flex-row'
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border',
          isUser 
            ? 'bg-primary border-primary' 
            : 'bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600'
        )}
      >
        {isUser ? (
          <User className="w-5 h-5 text-primary-foreground" />
        ) : (
          <Bot className="w-5 h-5 text-slate-700 dark:text-slate-200" />
        )}
      </div>

      {/* Mensagem */}
      <div className={cn('flex flex-col', isUser ? 'items-end' : 'items-start', 'flex-1')}>
        <div
          className={cn(
            'rounded-lg px-4 py-2 max-w-[80%] relative group border',
            isUser
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card text-card-foreground border-border dark:bg-slate-800 dark:border-slate-700'
          )}
        >
          {isUser ? (
            <p className="text-sm whitespace-pre-wrap">{content}</p>
          ) : (
            <>
              <div className="text-sm chatbot-markdown pb-6">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {content}
                </ReactMarkdown>
              </div>
              {/* Botão de copiar */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute bottom-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-slate-200 dark:hover:bg-slate-600"
                onClick={handleCopy}
                title={copied ? "Copiado!" : "Copiar mensagem"}
              >
                {copied ? (
                  <Check className="h-3 w-3 text-green-500" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </>
          )}
        </div>
        <span className="text-xs text-muted-foreground mt-1">
          {timestamp.toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
    </div>
  );
}
