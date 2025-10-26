import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { devicesAPI } from '@/services/api';
import { toast } from 'sonner';

export function useDevices() {
  return useQuery({
    queryKey: ['devices'],
    queryFn: devicesAPI.getAll,
    staleTime: 30000, // 30 segundos
  });
}

export function useDeviceData(deviceId?: string) {
  return useQuery({
    queryKey: ['deviceData', deviceId],
    queryFn: () => devicesAPI.getData(deviceId),
    refetchInterval: 10000, // Atualiza a cada 10 segundos
    staleTime: 5000,
  });
}

export function useDeviceConfig(deviceId: string) {
  return useQuery({
    queryKey: ['deviceConfig', deviceId],
    queryFn: () => devicesAPI.getConfig(deviceId),
    enabled: !!deviceId,
  });
}

export function useUpdateDeviceConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ deviceId, config }: { deviceId: string; config: any }) =>
      devicesAPI.updateConfig(deviceId, config),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['deviceConfig', variables.deviceId] });
      toast.success('Configuração atualizada com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao atualizar configuração: ${error.message}`);
    },
  });
}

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
