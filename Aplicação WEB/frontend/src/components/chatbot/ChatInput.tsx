import { useState, KeyboardEvent, useRef, useEffect } from "react";
import { Send, Loader2, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSend: (message: string) => void;
  onVoiceClick?: () => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({
  onSend,
  onVoiceClick,
  disabled = false,
  placeholder = "Digite sua pergunta...",
}: ChatInputProps) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-focus quando não estiver desabilitado
  useEffect(() => {
    if (!disabled && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [disabled]);

  // Auto-resize do textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (trimmed && !disabled && trimmed.length <= 1000) {
      onSend(trimmed);
      setInput("");
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex gap-2 items-end">
      <div className="flex-1 relative">
        <Textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => {
            if (e.target.value.length <= 1000) {
              setInput(e.target.value);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className="min-h-[60px] max-h-[200px] resize-none pr-16"
          rows={2}
        />
        <div
          className={cn(
            "absolute bottom-2 right-2 text-xs",
            input.length > 900
              ? "text-destructive font-semibold"
              : "text-muted-foreground"
          )}
        >
          {input.length}/1000
        </div>
      </div>
      <Button
        onClick={() => {
          console.log("Botão de voz clicado!");
          console.log("onVoiceClick existe?", !!onVoiceClick);
          console.log("disabled?", disabled);
          if (onVoiceClick) {
            console.log("Chamando onVoiceClick...");
            onVoiceClick();
          } else {
            console.error("onVoiceClick não está definido!");
          }
        }}
        disabled={disabled}
        size="icon"
        variant="outline"
        className="h-[60px] w-[60px] flex-shrink-0"
        title="Conversar por voz"
      >
        <Mic className="h-5 w-5" />
      </Button>
      <Button
        onClick={handleSend}
        disabled={disabled || !input.trim()}
        size="icon"
        className="h-[60px] w-[60px] flex-shrink-0"
      >
        {disabled ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <Send className="h-5 w-5" />
        )}
      </Button>
    </div>
  );
}
