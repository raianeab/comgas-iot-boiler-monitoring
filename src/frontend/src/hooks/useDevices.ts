/**
 * Hooks para Gerenciamento de Dispositivos
 * 
 * Conjunto de hooks React Query para operações com dispositivos IoT:
 * - Listagem de dispositivos
 * - Consulta de dados de telemetria
 * - Gerenciamento de configurações
 * - Operações OTA (Over-The-Air updates)
 * 
 * Todos os hooks usam React Query para cache, refetch automático
 * e gerenciamento de estado de loading/error.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { devicesAPI } from '@/services/api';
import { toast } from 'sonner';

/**
 * Hook para listar todos os dispositivos
 * 
 * Retorna lista de dispositivos disponíveis para o usuário.
 * Cache de 30 segundos reduz requisições desnecessárias.
 */
export function useDevices() {
  return useQuery({
    queryKey: ['devices'],
    queryFn: devicesAPI.getAll,
    staleTime: 30000, // 30 segundos - dispositivos mudam raramente
  });
}

/**
 * Hook para obter dados de telemetria
 * 
 * Suporta filtros opcionais (deviceId, datas, limit).
 * Se filtros de data estiverem presentes, desabilita refetch automático
 * (dados históricos não mudam). Caso contrário, atualiza a cada 10s.
 * 
 * @param deviceId - ID do dispositivo (opcional)
 * @param startDate - Data inicial para filtro (opcional)
 * @param endDate - Data final para filtro (opcional)
 * @param limit - Limite de registros (opcional)
 */
export function useDeviceData(deviceId?: string, startDate?: string, endDate?: string, limit?: number) {
  return useQuery({
    queryKey: ['deviceData', deviceId, startDate, endDate, limit],
    queryFn: () => devicesAPI.getData(deviceId, startDate, endDate, limit),
    // Não atualizar automaticamente se houver filtro de data (dados históricos)
    refetchInterval: startDate || endDate ? undefined : 10000,
    staleTime: 5000, // 5 segundos para dados em tempo real
  });
}

/**
 * Hook para obter configuração de um dispositivo
 * 
 * Só executa se deviceId for fornecido (enabled: !!deviceId).
 * Configurações mudam raramente, então não há refetch automático.
 * 
 * @param deviceId - ID do dispositivo (obrigatório)
 */
export function useDeviceConfig(deviceId: string) {
  return useQuery({
    queryKey: ['deviceConfig', deviceId],
    queryFn: () => devicesAPI.getConfig(deviceId),
    enabled: !!deviceId, // Só executa se deviceId existir
  });
}

/**
 * Hook para atualizar configuração de dispositivo
 * 
 * Mutation que atualiza configuração e invalida cache para
 * forçar refetch da configuração atualizada.
 * 
 * @returns Mutation com callbacks de sucesso/erro
 */
export function useUpdateDeviceConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ deviceId, config }: { deviceId: string; config: any }) =>
      devicesAPI.updateConfig(deviceId, config),
    onSuccess: (_, variables) => {
      // Invalidar cache para forçar refetch
      queryClient.invalidateQueries({ queryKey: ['deviceConfig', variables.deviceId] });
      toast.success('Configuração atualizada com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao atualizar configuração: ${error.message}`);
    },
  });
}

/**
 * Hook para iniciar atualização OTA (Over-The-Air)
 * 
 * Inicia processo de atualização de firmware do dispositivo.
 * Operação assíncrona que pode levar vários minutos.
 * 
 * @returns Mutation com feedback de sucesso/erro
 */
export function useTriggerOTA() {
  return useMutation({
    mutationFn: (deviceId: string) => devicesAPI.triggerOTA(deviceId),
    onSuccess: () => {
      toast.success('Atualização OTA iniciada!');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao iniciar OTA: ${error.message}`);
    },
  });
}
