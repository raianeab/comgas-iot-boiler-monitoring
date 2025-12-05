/**
 * Serviço de API do Frontend
 * 
 * Centraliza todas as chamadas HTTP para o backend, incluindo:
 * - Gerenciamento de autenticação (tokens JWT)
 * - Tratamento de erros consistente
 * - Configuração de headers padrão
 * 
 * Todas as funções retornam Promises que podem ser usadas com async/await
 * ou com hooks como useApi.
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/**
 * Função auxiliar para fazer requisições HTTP
 * 
 * Encapsula a lógica comum de todas as requisições:
 * - Adiciona token JWT automaticamente se disponível
 * - Trata erros de forma consistente
 * - Configura headers padrão
 * 
 * @param endpoint - Caminho da API (ex: '/api/devices')
 * @param options - Opções do fetch (method, body, headers customizados, etc)
 * @returns Promise com os dados da resposta
 * @throws {Error} Se a requisição falhar
 */
async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  // Obter token JWT do localStorage (armazenado após login)
  const token = localStorage.getItem('token');
  
  // Configurar headers padrão
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers, // Permite sobrescrever headers padrão
  };

  // Adicionar token de autenticação se disponível
  // Formato: "Bearer <token>" conforme especificação JWT
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Fazer requisição HTTP
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Tratar erros HTTP (status codes 4xx, 5xx)
  if (!response.ok) {
    // Tentar extrair mensagem de erro do body JSON
    // Se falhar, usar mensagem genérica
    const error = await response.json().catch(() => ({ error: 'Erro desconhecido' }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }

  // Retornar dados parseados como JSON
  return response.json();
}

/**
 * API de Autenticação
 * 
 * Gerencia login, registro e logout. Armazena token JWT automaticamente
 * após login bem-sucedido.
 */
export const authAPI = {
  /**
   * Realiza login do usuário
   * 
   * @param email - Email do usuário
   * @param password - Senha do usuário
   * @returns Dados do usuário e token JWT
   * 
   * @note O token é armazenado automaticamente no localStorage
   */
  login: async (email: string, password: string) => {
    const data = await fetchAPI('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    
    // Armazenar token JWT para uso em requisições futuras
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
