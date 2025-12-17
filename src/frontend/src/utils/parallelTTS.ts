/**
 * Sistema de TTS Paralelo com Streaming
 * Divide texto em chunks e processa em paralelo para reprodução mais rápida
 * Inclui processamento de prosódia para pausas naturais
 */

import { processProsody, calculateNaturalPause } from './prosodyProcessor';

interface TTSChunk {
  index: number;
  text: string;
  audio: HTMLAudioElement | null;
  status: 'pending' | 'loading' | 'ready' | 'playing' | 'played' | 'error';
}

export class ParallelTTSPlayer {
  private chunks: TTSChunk[] = [];
  private currentIndex = 0;
  private isPlaying = false;
  private isDestroyed = false;
  private apiUrl: string;
  private onStartSpeaking?: () => void;
  private hasCalledStartCallback = false;

  constructor(apiUrl: string, onStartSpeaking?: () => void) {
    this.apiUrl = apiUrl;
    this.onStartSpeaking = onStartSpeaking;
  }

  /**
   * Divide texto em chunks inteligentes por sentenças completas
   * Usa número adaptável de APIs conforme necessário
   * Melhoria: agrupa sentenças pequenas e evita chunks muito pequenos
   */
  private splitText(text: string, maxChunks: number = 8, minChunkSize: number = 50): string[] {
    // Limpar texto
    const cleanText = text.trim();
    
    if (cleanText.length < minChunkSize) {
      return [cleanText];
    }
    
    // Dividir por sentenças completas (ponto, exclamação, interrogação)
    const sentences: string[] = [];
    let start = 0;
    for (let i = 0; i < cleanText.length; i++) {
      const ch = cleanText[i];
      if (ch === '.' || ch === '!' || ch === '?') {
        const segment = cleanText.slice(start, i + 1).trim();
        if (segment) sentences.push(segment);
        start = i + 1;
      }
    }
    if (start < cleanText.length) {
      const tail = cleanText.slice(start).trim();
      if (tail) sentences.push(tail);
    }
    
    // Agrupar sentenças pequenas
    const groupedSentences: string[] = [];
    let currentGroup = '';
    
    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      if (!trimmed) continue;
      
      // Se a sentença sozinha já é grande, adicionar como chunk separado
      if (trimmed.length >= minChunkSize) {
        if (currentGroup) {
          groupedSentences.push(currentGroup.trim());
          currentGroup = '';
        }
        groupedSentences.push(trimmed);
      } else {
        // Agrupar sentenças pequenas até atingir tamanho mínimo
        currentGroup += (currentGroup ? ' ' : '') + trimmed;
        if (currentGroup.length >= minChunkSize) {
          groupedSentences.push(currentGroup.trim());
          currentGroup = '';
        }
      }
    }
    
    // Adicionar grupo restante
    if (currentGroup.trim()) {
      groupedSentences.push(currentGroup.trim());
    }
    
    if (groupedSentences.length === 0) {
      return [cleanText];
    }
    
    // Se tiver poucas sentenças agrupadas, retornar como está
    if (groupedSentences.length <= maxChunks) {
      return groupedSentences;
    }
    
    // Se tiver muitas, agrupar ainda mais
    const chunks: string[] = [];
    const sentencesPerChunk = Math.ceil(groupedSentences.length / maxChunks);
    
    for (let i = 0; i < groupedSentences.length; i += sentencesPerChunk) {
      const chunkSentences = groupedSentences.slice(i, i + sentencesPerChunk);
      chunks.push(chunkSentences.join(' ').trim());
    }
    
    return chunks;
  }

  /**
   * Gera áudio para um chunk específico com retry
   */
  private async generateChunkAudio(chunk: TTSChunk, retryCount: number = 0): Promise<void> {
    if (this.isDestroyed) {
      chunk.status = 'error';
      return;
    }

    chunk.status = 'loading';
    console.log(`🔊 [CHUNK ${chunk.index + 1}] Gerando áudio${retryCount > 0 ? ` (tentativa ${retryCount + 1})` : ''}...`);
    
    const startTime = Date.now();
    
    try {
    const response = await fetch(`${this.apiUrl}/api/gemini-tts/generate-speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: chunk.text }),
    });

    if (!response.ok) {
        // Retry em caso de erro 429 (rate limit) ou 5xx
        if ((response.status === 429 || response.status >= 500) && retryCount < 2) {
          const delay = (retryCount + 1) * 1000; // Backoff exponencial
          console.log(`⏳ [CHUNK ${chunk.index + 1}] Aguardando ${delay}ms antes de tentar novamente...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          return this.generateChunkAudio(chunk, retryCount + 1);
        }
      throw new Error(`API error: ${response.status}`);
    }

    const audioBlob = await response.blob();
      
      if (this.isDestroyed) {
        // Se foi destruído, não criar o URL
        chunk.status = 'error';
        return;
      }

    const audioUrl = URL.createObjectURL(audioBlob);
    const audio = new Audio(audioUrl);

      // Limpar URL se o áudio falhar durante carregamento
      audio.onerror = () => {
        try {
          URL.revokeObjectURL(audioUrl);
        } catch (e) {
          // Ignorar erro
        }
      };

    chunk.audio = audio;
    chunk.status = 'ready';
    
    const duration = Date.now() - startTime;
    console.log(`✅ [CHUNK ${chunk.index + 1}] Pronto em ${duration}ms`);
    } catch (error) {
      console.error(`❌ [CHUNK ${chunk.index + 1}] Erro ao gerar áudio:`, error);
      
      // Limpar URL se houver erro
      if (chunk.audio) {
        try {
          URL.revokeObjectURL(chunk.audio.src);
        } catch (e) {
          // Ignorar erro ao limpar
        }
      }
      
      chunk.status = 'error';
      throw error;
    }
  }

  /**
   * Reproduz um chunk específico
   */
  private async playChunk(chunk: TTSChunk): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.isDestroyed) {
        reject(new Error('Player foi destruído'));
        return;
      }

      if (!chunk.audio) {
        reject(new Error('Áudio não disponível'));
        return;
      }

      chunk.status = 'playing';
      console.log(`▶️ [CHUNK ${chunk.index + 1}] Reproduzindo...`);

      // Chamar callback apenas no primeiro chunk quando realmente começar a tocar
      if (!this.hasCalledStartCallback && this.onStartSpeaking) {
        this.hasCalledStartCallback = true;
        // Chamar callback quando o áudio realmente começar a tocar
        chunk.audio.addEventListener('play', () => {
          if (!this.isDestroyed && this.onStartSpeaking) {
            console.log('🗣️ [CALLBACK] Áudio realmente começou a tocar');
            this.onStartSpeaking();
          }
        }, { once: true });
      }

      const cleanup = () => {
        if (chunk.audio) {
          try {
            URL.revokeObjectURL(chunk.audio.src);
          } catch (e) {
            // Ignorar erro ao limpar
          }
        }
      };

      chunk.audio.onended = () => {
        chunk.status = 'played';
        console.log(`✅ [CHUNK ${chunk.index + 1}] Finalizado`);
        cleanup();
        resolve();
      };

      chunk.audio.onerror = (e) => {
        chunk.status = 'error';
        console.error(`❌ [CHUNK ${chunk.index + 1}] Erro na reprodução:`, e);
        cleanup();
        reject(e);
      };

      chunk.audio.onabort = () => {
        chunk.status = 'error';
        cleanup();
        reject(new Error('Reprodução abortada'));
      };

      chunk.audio.play().catch((error) => {
        cleanup();
        reject(error);
      });
    });
  }

  /**
   * Aguarda até que um chunk esteja pronto
   */
  private async waitForChunk(chunk: TTSChunk, timeout: number = 30000): Promise<void> {
    const startTime = Date.now();
    
    while (chunk.status !== 'ready' && chunk.status !== 'error') {
      if (Date.now() - startTime > timeout) {
        throw new Error(`Timeout aguardando chunk ${chunk.index + 1}`);
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    if (chunk.status === 'error') {
      throw new Error(`Chunk ${chunk.index + 1} falhou ao carregar`);
    }
  }

  /**
   * Reproduz todos os chunks em sequência, com carregamento paralelo e buffering
   */
  async play(text: string): Promise<void> {
    console.log('🎬 [PARALLEL TTS] Iniciando...');
    const overallStart = Date.now();

    // 1. Processar prosódia (adicionar pausas naturais, preservar hesitações)
    const processedText = processProsody(text);
    console.log('🎭 [PROSODY] Texto processado com prosódia');

    // 2. Dividir texto em chunks
    const textChunks = this.splitText(processedText);
    console.log(`📦 [PARALLEL TTS] Dividido em ${textChunks.length} chunks`);

    // 2. Criar estrutura de chunks
    this.chunks = textChunks.map((text, index) => ({
      index,
      text,
      audio: null,
      status: 'pending' as const,
    }));

    // 3. Iniciar carregamento de TODOS os chunks em paralelo
    const loadPromises = this.chunks.map(chunk => 
      this.generateChunkAudio(chunk).catch(err => {
        console.error(`❌ Erro no chunk ${chunk.index + 1}:`, err);
        // Marcar como erro, mas continuar com outros chunks
        chunk.status = 'error';
      })
    );

    // 4. Aguardar APENAS o primeiro chunk ficar pronto
    console.log('⏳ [PARALLEL TTS] Aguardando primeiro chunk...');
    
    try {
    await this.waitForChunk(this.chunks[0]);
    } catch (error) {
      console.error('❌ [PARALLEL TTS] Erro ao aguardar primeiro chunk:', error);
      // Se o primeiro chunk falhar, tentar com o próximo que estiver pronto
      let foundReady = false;
      for (let i = 1; i < this.chunks.length; i++) {
        if (this.chunks[i].status === 'ready') {
          console.log(`✅ [PARALLEL TTS] Usando chunk ${i + 1} como primeiro`);
          foundReady = true;
          break;
        }
      }
      if (!foundReady) {
        throw new Error('Nenhum chunk foi gerado com sucesso');
      }
    }
    
    const timeToFirstAudio = Date.now() - overallStart;
    console.log(`⚡ [PARALLEL TTS] Primeiro áudio pronto em ${timeToFirstAudio}ms`);

    // 5. Reproduzir chunks em sequência com buffering (garantir próximo pronto)
    // O callback será chamado quando o áudio realmente começar a tocar (evento 'play')
    this.isPlaying = true;
    
    for (let i = 0; i < this.chunks.length; i++) {
      if (!this.isPlaying) break;

      const chunk = this.chunks[i];
      const nextChunk = this.chunks[i + 1];
      
      // Aguardar chunk atual estar pronto (se ainda não estiver)
      if (chunk.status !== 'ready') {
        console.log(`⏳ [CHUNK ${i + 1}] Aguardando...`);
        await this.waitForChunk(chunk);
      }

      // BUFFERING: Garantir que o próximo chunk esteja pronto antes de reproduzir o atual
      if (nextChunk && nextChunk.status !== 'ready' && nextChunk.status !== 'error') {
        console.log(`🔄 [BUFFERING] Aguardando chunk ${i + 2} antes de reproduzir ${i + 1}...`);
        await this.waitForChunk(nextChunk);
        console.log(`✅ [BUFFERING] Chunk ${i + 2} pronto, reproduzindo ${i + 1}`);
      }

      // Reproduzir chunk atual (próximo já está pronto)
      try {
      await this.playChunk(chunk);
        
        // Adicionar pausa natural entre chunks (prosódia)
        if (nextChunk && this.isPlaying) {
          const pauseDuration = calculateNaturalPause(
            chunk.text,
            i === 0 ? 'start' : i === this.chunks.length - 1 ? 'end' : 'middle'
          );
          if (pauseDuration > 0) {
            await new Promise(resolve => setTimeout(resolve, pauseDuration));
          }
        }
      } catch (error) {
        console.error(`❌ Erro ao reproduzir chunk ${chunk.index + 1}:`, error);
        // Continuar com próximo chunk mesmo se houver erro
        if (chunk.audio) {
          try {
            URL.revokeObjectURL(chunk.audio.src);
          } catch (e) {
            // Ignorar erro
          }
        }
      }
    }

    // 7. Aguardar todos os carregamentos terminarem (cleanup)
    await Promise.allSettled(loadPromises);

    // 8. Limpar todos os URLs restantes
    this.chunks.forEach(chunk => {
      if (chunk.audio && chunk.status !== 'played') {
        try {
          URL.revokeObjectURL(chunk.audio.src);
        } catch (e) {
          // Ignorar erro
        }
      }
    });

    const totalTime = Date.now() - overallStart;
    console.log(`✅ [PARALLEL TTS] Concluído em ${totalTime}ms`);
    
    this.isPlaying = false;
    this.hasCalledStartCallback = false;
  }

  /**
   * Para a reprodução
   */
  stop(): void {
    this.isPlaying = false;
    
    this.chunks.forEach(chunk => {
      if (chunk.audio) {
        chunk.audio.pause();
        chunk.audio.currentTime = 0;
      }
    });
  }

  /**
   * Limpa recursos
   */
  cleanup(): void {
    this.isDestroyed = true;
    this.stop();
    
    this.chunks.forEach(chunk => {
      if (chunk.audio) {
        try {
          chunk.audio.pause();
          chunk.audio.currentTime = 0;
        URL.revokeObjectURL(chunk.audio.src);
        chunk.audio = null;
        } catch (e) {
          // Ignorar erros ao limpar
        }
      }
    });
    
    this.chunks = [];
    this.hasCalledStartCallback = false;
  }
}
