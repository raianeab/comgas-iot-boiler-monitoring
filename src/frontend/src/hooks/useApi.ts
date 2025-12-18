/**
 * Hook customizado para chamadas de API
 * Implementa tratamento consistente de loading/error/data
 * Reduz duplicação de código em componentes
 */

import { useState, useCallback } from 'react';

/**
 * Estado da requisição API
 */
interface ApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * Opções para configurar o hook
 */
interface UseApiOptions {
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
  showToast?: boolean;
}

/**
 * Hook para gerenciar chamadas de API com estado consistente
 * 
 * @template T - Tipo dos dados retornados pela API
 * @param apiFunction - Função assíncrona que faz a chamada à API
 * @param options - Opções de configuração (callbacks, toast, etc)
 * @returns Estado e função para executar a chamada
 * 
 * @example
 * // Uso básico
 * const { data, loading, error, execute } = useApi(fetchUserData);
 * 
 * useEffect(() => {
 *   execute(userId);
 * }, [userId]);
 * 
 * if (loading) return <Spinner />;
 * if (error) return <Error message={error} />;
 * return <UserProfile data={data} />;
 * 
 * @example
 * // Com callbacks
 * const { execute } = useApi(createUser, {
 *   onSuccess: (user) => navigate(`/users/${user.id}`),
 *   onError: (error) => console.error(error)
 * });
 */
export function useApi<T = any, Args extends any[] = any[]>(
  apiFunction: (...args: Args) => Promise<T>,
  options: UseApiOptions = {}
) {
  const [state, setState] = useState<ApiState<T>>({
    data: null,
    loading: false,
    error: null,
  });

  /**
   * Executa a chamada à API
   */
  const execute = useCallback(
    async (...args: Args) => {
      setState({ data: null, loading: true, error: null });

      try {
        const result = await apiFunction(...args);
        setState({ data: result, loading: false, error: null });
        
        if (options.onSuccess) {
          options.onSuccess(result);
        }

        return result;
      } catch (error: any) {
        const errorMessage = error.response?.data?.error || error.message || 'Erro desconhecido';
        setState({ data: null, loading: false, error: errorMessage });
        
        if (options.onError) {
          options.onError(errorMessage);
        }

        throw error;
      }
    },
    [apiFunction, options]
  );

  /**
   * Reseta o estado para valores iniciais
   */
  const reset = useCallback(() => {
    setState({ data: null, loading: false, error: null });
  }, []);

  return {
    ...state,
    execute,
    reset,
  };
}

/**
 * Hook para chamadas de API que executam automaticamente ao montar
 * 
 * @template T - Tipo dos dados retornados pela API
 * @param apiFunction - Função assíncrona que faz a chamada à API
 * @param args - Argumentos para passar à função
 * @param options - Opções de configuração
 * @returns Estado da requisição
 * 
 * @example
 * const { data, loading, error, refetch } = useApiOnMount(
 *   fetchUserData,
 *   [userId]
 * );
 * 
 * if (loading) return <Spinner />;
 * if (error) return <Error message={error} />;
 * return <UserProfile data={data} onUpdate={refetch} />;
 */
export function useApiOnMount<T = any, Args extends any[] = any[]>(
  apiFunction: (...args: Args) => Promise<T>,
  args: Args,
  options: UseApiOptions = {}
) {
  const { data, loading, error, execute, reset } = useApi(apiFunction, options);

  // Executar automaticamente ao montar
  useCallback(() => {
    execute(...args);
  }, [execute, ...args])();

  return {
    data,
    loading,
    error,
    refetch: () => execute(...args),
    reset,
  };
}
