/**
 * Normalizador de Roles
 * 
 * Normaliza roles do banco de dados para o formato esperado pelo sistema.
 * Garante compatibilidade entre diferentes nomenclaturas de roles.
 * 
 * O banco pode ter: 'operator', 'viewer'
 * O sistema espera: 'operador', 'visualizador'
 */

/**
 * Roles válidos no sistema
 */
export type NormalizedRole = 'admin' | 'engenheiro' | 'operador' | 'visualizador';

/**
 * Mapeamento de roles do banco para roles normalizados
 */
const roleMapping: Record<string, NormalizedRole> = {
  // Formatos do banco (antigos)
  'operator': 'operador',
  'viewer': 'visualizador',
  // Formatos já normalizados
  'operador': 'operador',
  'visualizador': 'visualizador',
  'admin': 'admin',
  'engenheiro': 'engenheiro',
  // Aliases alternativos
  'sindico': 'admin',
  'zelador': 'operador',
};

/**
 * Normaliza um role do banco de dados para o formato esperado pelo sistema
 * 
 * @param role - Role do banco de dados (pode ser 'operator', 'viewer', 'operador', etc)
 * @returns Role normalizado ('operador', 'visualizador', 'admin', 'engenheiro')
 */
export function normalizeRole(role: string | null | undefined): NormalizedRole {
  if (!role) {
    return 'visualizador'; // Default mais restritivo
  }

  const normalized = roleMapping[role.toLowerCase()];
  if (normalized) {
    return normalized;
  }

  // Se não encontrou no mapeamento, tentar usar diretamente (caso já esteja normalizado)
  const validRoles: NormalizedRole[] = ['admin', 'engenheiro', 'operador', 'visualizador'];
  if (validRoles.includes(role.toLowerCase() as NormalizedRole)) {
    return role.toLowerCase() as NormalizedRole;
  }

  // Fallback: retornar visualizador (mais restritivo)
  console.warn(`Role desconhecido: ${role}. Usando 'visualizador' como fallback.`);
  return 'visualizador';
}

/**
 * Verifica se um role é válido
 */
export function isValidRole(role: string): role is NormalizedRole {
  const validRoles: NormalizedRole[] = ['admin', 'engenheiro', 'operador', 'visualizador'];
  return validRoles.includes(role.toLowerCase() as NormalizedRole);
}

