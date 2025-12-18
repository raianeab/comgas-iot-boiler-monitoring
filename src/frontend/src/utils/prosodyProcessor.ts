/**
 * Processador de Prosódia para TTS
 * Adiciona pausas naturais e melhora o ritmo da fala
 */

/**
 * Processa texto para adicionar pausas naturais baseadas em prosódia
 * - Detecta hesitações e interjeições
 * - Adiciona pausas após vírgulas, pontos, etc.
 * - Preserva hesitações naturais do texto
 */
export function processProsody(text: string): string {
  let processed = text.trim();
  
  // Padrões de hesitações e interjeições comuns
  const hesitationPatterns = [
    /\b(hmm|hm|é\.\.\.|deixa eu pensar|quer dizer|na verdade|ou melhor|ah, espera)\b/gi,
    /\b(olha|veja|veja só|perceba|note que)\b/gi,
  ];
  
  // Padrões de comentários metacognitivos
  const metacognitivePatterns = [
    /\b(essa é uma boa pergunta|interessante|veja bem|é interessante porque)\b/gi,
  ];
  
  // 1. Preservar hesitações existentes (já estão no texto do Gemini)
  // Não precisamos modificar, apenas garantir que sejam respeitadas
  
  // 2. Adicionar pausas naturais após pontuação
  // Vírgulas: pausa curta (já natural no TTS, mas garantimos)
  processed = processed.replace(/,(\s*)/g, ', $1');
  
  // Pontos finais: pausa média (já natural, mas garantimos espaço)
  processed = processed.replace(/\.(\s*)/g, '. $1');
  
  // Interrogações e exclamações: pausa média-longa
  processed = processed.replace(/([!?])(\s*)/g, '$1 $2');
  
  // 3. Três pontos (reticências): pausa mais longa
  processed = processed.replace(/\.\.\.(\s*)/g, '... $1');
  
  // 4. Dois pontos: pausa curta
  processed = processed.replace(/:(\s*)/g, ': $1');
  
  // 5. Preservar hesitações com reticências (ex: "é...", "hmm...")
  // Já estão no texto, apenas garantimos espaçamento
  
  // 6. Normalizar espaços múltiplos
  processed = processed.replace(/\s+/g, ' ');
  
  return processed.trim();
}

/**
 * Calcula duração estimada de pausa baseada no contexto
 * Usado para adicionar delays naturais entre chunks
 */
export function calculateNaturalPause(text: string, position: 'start' | 'middle' | 'end'): number {
  // Pausas mais longas no início (hesitação inicial)
  if (position === 'start') {
    // Se começa com hesitação, pausa um pouco mais
    if (/^(hmm|é\.\.\.|deixa eu pensar|quer dizer)/i.test(text.trim())) {
      return 300; // 300ms
    }
    return 200; // 200ms padrão
  }
  
  // Pausas médias no meio (transições)
  if (position === 'middle') {
    // Se termina com vírgula ou ponto, pausa natural
    if (/[,.]\s*$/.test(text.trim())) {
      return 150; // 150ms
    }
    return 100; // 100ms padrão
  }
  
  // Pausas curtas no final (antes do próximo chunk)
  return 50; // 50ms
}

/**
 * Detecta se o texto contém hesitações ou interjeições
 */
export function hasHesitation(text: string): boolean {
  const hesitationPatterns = [
    /\b(hmm|hm|é\.\.\.|deixa eu pensar|quer dizer|na verdade|ou melhor|ah, espera)\b/i,
    /\b(olha|veja|veja só)\b/i,
  ];
  
  return hesitationPatterns.some(pattern => pattern.test(text));
}

/**
 * Detecta se o texto contém comentários metacognitivos
 */
export function hasMetacognitiveComment(text: string): boolean {
  const patterns = [
    /\b(essa é uma boa pergunta|interessante|veja bem|é interessante porque)\b/i,
  ];
  
  return patterns.some(pattern => pattern.test(text));
}


