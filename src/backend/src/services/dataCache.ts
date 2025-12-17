/**
 * Cache simples em memória para otimizar queries do banco
 * Especialmente útil para modo voz onde latência é crítica
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // Time to live em milissegundos
}

class SimpleCache {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private defaultTTL: number = 30000; // 30 segundos por padrão

  /**
   * Obtém valor do cache
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    // Verificar se expirou
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  /**
   * Armazena valor no cache
   */
  set<T>(key: string, data: T, ttl?: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.defaultTTL,
    });
  }

  /**
   * Limpa cache expirado
   */
  clearExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Limpa todo o cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Remove entrada específica
   */
  delete(key: string): void {
    this.cache.delete(key);
  }
}

// Cache global
const cache = new SimpleCache();

// Limpar cache expirado a cada minuto (desabilitado em testes para evitar handles abertos)
if ((process.env.NODE_ENV || '').toLowerCase() !== 'test') {
  setInterval(() => {
    cache.clearExpired();
  }, 60000).unref();
}

/**
 * Gera chave de cache baseada em função e parâmetros
 */
function generateCacheKey(functionName: string, ...params: any[]): string {
  return `${functionName}:${JSON.stringify(params)}`;
}

/**
 * Wrapper para cachear resultados de funções assíncronas
 */
export async function cached<T>(
  key: string,
  fn: () => Promise<T>,
  ttl?: number
): Promise<T> {
  // Tentar obter do cache
  const cached = cache.get<T>(key);
  if (cached !== null) {
    console.log(`✅ [CACHE HIT] ${key}`);
    return cached;
  }

  // Executar função e cachear resultado
  console.log(`❌ [CACHE MISS] ${key}`);
  const result = await fn();
  cache.set(key, result, ttl);
  return result;
}

/**
 * Cache específico para dados do dispositivo (TTL maior)
 */
export async function getCachedDeviceInfo(userId: string, fn: () => Promise<string>): Promise<string> {
  const key = generateCacheKey('deviceInfo', userId);
  return cached(key, fn, 60000); // 1 minuto
}

/**
 * Cache para dados de consumo (TTL menor - dados mudam mais)
 */
export async function getCachedConsumptionData(
  userId: string,
  days: number,
  fn: () => Promise<string>
): Promise<string> {
  const key = generateCacheKey('consumption', userId, days);
  return cached(key, fn, 15000); // 15 segundos
}

/**
 * Cache para estatísticas do sistema (TTL médio)
 */
export async function getCachedSystemStats(userId: string, fn: () => Promise<string>): Promise<string> {
  const key = generateCacheKey('systemStats', userId);
  return cached(key, fn, 30000); // 30 segundos
}

/**
 * Invalidar cache quando dados são atualizados
 */
export function invalidateCache(pattern?: string): void {
  if (pattern) {
    // Invalidar apenas entradas que correspondem ao padrão
    // Nota: seria necessário expor método interno, mas por ora apenas limpar tudo
    cache.clear();
  } else {
    cache.clear();
  }
}

export default cache;

