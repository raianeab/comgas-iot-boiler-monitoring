/**
 * Sistema de TTS Paralelo com Streaming
 * Divide texto em chunks e processa em paralelo para reprodução mais rápida
 */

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
  private apiUrl: string;
  private onStartSpeaking?: () => void;

  constructor(apiUrl: string, onStartSpeaking?: () => void) {
    this.apiUrl = apiUrl;
    this.onStartSpeaking = onStartSpeaking;
  }

  /**
   * Divide texto em chunks inteligentes por sentenças completas
   * Usa número adaptável de APIs conforme necessário
   */
  private splitText(text: string, maxChunks: number = 8): string[] {
    // Dividir por sentenças completas (ponto, exclamação, interrogação)
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    
    // Filtrar sentenças muito pequenas (menos de 10 caracteres)
    const validSentences = sentences
      .map(s => s.trim())
      .filter(s => s.length >= 10);
    
    if (validSentences.length === 0) {
      return [text];
    }
    
    // Se tiver poucas sentenças, usar 1 sentença por chunk
    if (validSentences.length <= maxChunks) {
      return validSentences;
    }
    
    // Se tiver muitas sentenças, agrupar em chunks balanceados
    const chunks: string[] = [];
    const sentencesPerChunk = Math.ceil(validSentences.length / maxChunks);
    
    for (let i = 0; i < validSentences.length; i += sentencesPerChunk) {
      const chunkSentences = validSentences.slice(i, i + sentencesPerChunk);
      chunks.push(chunkSentences.join(' ').trim());
    }
    
    return chunks;
  }

  /**
   * Gera áudio para um chunk específico
   */
  private async generateChunkAudio(chunk: TTSChunk): Promise<void> {
    chunk.status = 'loading';
    console.log(`🔊 [CHUNK ${chunk.index + 1}] Gerando áudio...`);
    
    const startTime = Date.now();
    const response = await fetch(`${this.apiUrl}/api/gemini-tts/generate-speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: chunk.text }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    const audio = new Audio(audioUrl);

    chunk.audio = audio;
    chunk.status = 'ready';
    
    const duration = Date.now() - startTime;
    console.log(`✅ [CHUNK ${chunk.index + 1}] Pronto em ${duration}ms`);
  }

  /**
   * Reproduz um chunk específico
   */
  private async playChunk(chunk: TTSChunk): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!chunk.audio) {
        reject(new Error('Áudio não disponível'));
        return;
      }

      chunk.status = 'playing';
      console.log(`▶️ [CHUNK ${chunk.index + 1}] Reproduzindo...`);

      chunk.audio.onended = () => {
        chunk.status = 'played';
        console.log(`✅ [CHUNK ${chunk.index + 1}] Finalizado`);
        URL.revokeObjectURL(chunk.audio!.src);
        resolve();
      };

      chunk.audio.onerror = (e) => {
        chunk.status = 'error';
        console.error(`❌ [CHUNK ${chunk.index + 1}] Erro na reprodução:`, e);
        reject(e);
      };

      chunk.audio.play().catch(reject);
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

    // 1. Dividir texto em chunks
    const textChunks = this.splitText(text);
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
        console.error(`Erro no chunk ${chunk.index + 1}:`, err);
      })
    );

    // 4. Aguardar APENAS o primeiro chunk ficar pronto
    console.log('⏳ [PARALLEL TTS] Aguardando primeiro chunk...');
    await this.waitForChunk(this.chunks[0]);
    
    const timeToFirstAudio = Date.now() - overallStart;
    console.log(`⚡ [PARALLEL TTS] Primeiro áudio pronto em ${timeToFirstAudio}ms`);

    // 5. Notificar que vai começar a falar (ANTES de reproduzir)
    if (this.onStartSpeaking) {
      console.log('🗣️ [PARALLEL TTS] Notificando início da fala...');
      this.onStartSpeaking();
    }

    // 6. Reproduzir chunks em sequência com buffering (garantir próximo pronto)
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
      await this.playChunk(chunk);
    }

    // 7. Aguardar todos os carregamentos terminarem (cleanup)
    await Promise.allSettled(loadPromises);

    const totalTime = Date.now() - overallStart;
    console.log(`✅ [PARALLEL TTS] Concluído em ${totalTime}ms`);
    
    this.isPlaying = false;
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
    this.stop();
    
    this.chunks.forEach(chunk => {
      if (chunk.audio) {
        URL.revokeObjectURL(chunk.audio.src);
        chunk.audio = null;
      }
    });
    
    this.chunks = [];
  }
}
