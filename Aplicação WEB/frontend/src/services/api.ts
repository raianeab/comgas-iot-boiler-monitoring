const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Função auxiliar para fazer requisições
async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token');
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Erro desconhecido' }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// Autenticação
export const authAPI = {
  login: async (email: string, password: string) => {
    const data = await fetchAPI('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    
    if (data.token) {
      localStorage.setItem('token', data.token);
    }
    
    return data;
  },

  register: async (email: string, password: string, full_name: string, role: string) => {
    return fetchAPI('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name, role }),
    });
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
};

// Dispositivos
export const devicesAPI = {
  getAll: async () => {
    return fetchAPI('/api/devices');
  },

  getData: async (deviceId?: string, startDate?: string, endDate?: string, limit?: number) => {
    const params = new URLSearchParams();
    if (deviceId) params.append('deviceId', deviceId);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (limit) params.append('limit', limit.toString());
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return fetchAPI(`/api/devices/data${query}`);
  },

  getConfig: async (deviceId: string) => {
    return fetchAPI(`/api/devices/${deviceId}/config`);
  },

  updateConfig: async (deviceId: string, config: any) => {
    return fetchAPI(`/api/devices/${deviceId}/config`, {
      method: 'PUT',
      body: JSON.stringify(config),
    });
  },

  triggerOTA: async (deviceId: string) => {
    return fetchAPI(`/api/devices/${deviceId}/ota`, {
      method: 'POST',
    });
  },
};

export default {
  auth: authAPI,
  devices: devicesAPI,
};
