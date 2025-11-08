import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ChatButtonProps {
  onClick: () => void;
  className?: string;
}

export function ChatButton({ onClick, className }: ChatButtonProps) {
  return (
    <Button
      onClick={onClick}
      size="icon"
      className={cn(
        'fixed bottom-4 right-4 h-14 w-14 rounded-full shadow-lg z-40',
        'hover:scale-110 transition-transform',
        className
      )}
    >
      <MessageCircle className="h-6 w-6" />
    </Button>
  );
}
