/**
 * Componentes reutilizáveis para estados de API
 * Reduz duplicação de código de loading/error/empty
 */

import { ReactNode } from 'react';
import { Loader2, AlertCircle, Inbox } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

/**
 * Props para ApiStateHandler
 */
interface ApiStateHandlerProps<T> {
  loading: boolean;
  error: string | null;
  data: T | null;
  children: (data: T) => ReactNode;
  loadingComponent?: ReactNode;
  errorComponent?: ReactNode;
  emptyComponent?: ReactNode;
  onRetry?: () => void;
  isEmpty?: (data: T) => boolean;
}

/**
 * Componente que gerencia estados de API (loading/error/empty/success)
 * Elimina código repetitivo de verificação de estados
 * 
 * @template T - Tipo dos dados da API
 * 
 * @example
 * <ApiStateHandler
 *   loading={loading}
 *   error={error}
 *   data={users}
 *   isEmpty={(users) => users.length === 0}
 *   onRetry={refetch}
 * >
 *   {(users) => (
 *     <UserList users={users} />
 *   )}
 * </ApiStateHandler>
 */
export function ApiStateHandler<T>({
  loading,
  error,
  data,
  children,
  loadingComponent,
  errorComponent,
  emptyComponent,
  onRetry,
  isEmpty,
}: ApiStateHandlerProps<T>) {
  // Estado: Loading
  if (loading) {
    return <>{loadingComponent || <LoadingState />}</>;
  }

  // Estado: Error
  if (error) {
    return <>{errorComponent || <ErrorState error={error} onRetry={onRetry} />}</>;
  }

  // Estado: No Data
  if (!data) {
    return <>{emptyComponent || <EmptyState />}</>;
  }

  // Estado: Empty (dados existem mas estão vazios)
  if (isEmpty && isEmpty(data)) {
    return <>{emptyComponent || <EmptyState />}</>;
  }

  // Estado: Success
  return <>{children(data)}</>;
}

/**
 * Componente de loading padrão
 */
export function LoadingState({ message = 'Carregando...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-4">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

/**
 * Componente de erro padrão
 */
export function ErrorState({ 
  error, 
  onRetry 
}: { 
  error: string; 
  onRetry?: () => void;
}) {
  return (
    <Alert variant="destructive" className="my-4">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Erro</AlertTitle>
      <AlertDescription className="flex flex-col gap-2">
        <span>{error}</span>
        {onRetry && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onRetry}
            className="w-fit"
          >
            Tentar novamente
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

/**
 * Componente de estado vazio padrão
 */
export function EmptyState({ 
  message = 'Nenhum dado encontrado',
  icon: Icon = Inbox
}: { 
  message?: string;
  icon?: any;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-4 text-muted-foreground">
      <Icon className="w-12 h-12" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

/**
 * Componente inline para loading (menor, para usar em botões)
 */
export function InlineLoading({ message }: { message?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="w-4 h-4 animate-spin" />
      {message && <span>{message}</span>}
    </span>
  );
}
