import { useQuery } from '@tanstack/react-query';

const DEVICE_UUID = '550e8400-e29b-41d4-a716-446655440000';

export function useDeviceStatus() {
  return useQuery({
    queryKey: ['deviceStatus', DEVICE_UUID],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const token = localStorage.getItem('token');
      
      const response = await fetch(`${API_URL}/api/device-status/${DEVICE_UUID}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) throw new Error('Erro ao buscar status do dispositivo');
      return response.json();
    },
    refetchInterval: 5000, // Atualizar a cada 5 segundos
  });
}
