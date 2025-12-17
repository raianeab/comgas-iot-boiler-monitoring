/**
 * Voice Activity Detection (VAD) Avançado
 * Detecta quando o usuário para de falar usando análise de energia de áudio
 */

export class VoiceActivityDetector {
  private analyser: AnalyserNode;
  private dataArray: Uint8Array;
  private silenceThreshold: number = 0.02; // Threshold para considerar silêncio (ajustável)
  private speechThreshold: number = 0.05; // Threshold para considerar fala
  private silenceDuration: number = 0; // Duração do silêncio atual (ms)
  private lastSpeechTime: number = 0; // Timestamp da última detecção de fala
  private minSilenceDuration: number = 600; // Duração mínima de silêncio para considerar fim de fala (ms)
  private maxSilenceDuration: number = 2000; // Duração máxima antes de forçar fim de fala (ms)
  private onSilenceDetected?: () => void;
  private onSpeechDetected?: () => void;
  private isMonitoring: boolean = false;
  private animationFrameId: number | null = null;
  private smoothingWindow: number[] = []; // Janela deslizante para suavizar
  private windowSize: number = 10; // Tamanho da janela

  constructor(
    analyser: AnalyserNode,
    options: {
      silenceThreshold?: number;
      speechThreshold?: number;
      minSilenceDuration?: number;
      maxSilenceDuration?: number;
      onSilenceDetected?: () => void;
      onSpeechDetected?: () => void;
    } = {}
  ) {
    this.analyser = analyser;
    this.analyser.fftSize = 256;
    this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    
    this.silenceThreshold = options.silenceThreshold ?? 0.02;
    this.speechThreshold = options.speechThreshold ?? 0.05;
    this.minSilenceDuration = options.minSilenceDuration ?? 600;
    this.maxSilenceDuration = options.maxSilenceDuration ?? 2000;
    this.onSilenceDetected = options.onSilenceDetected;
    this.onSpeechDetected = options.onSpeechDetected;
  }

  /**
   * Calcula energia RMS (Root Mean Square) do sinal de áudio
   */
  private calculateRMS(): number {
    this.analyser.getByteFrequencyData(this.dataArray);
    
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      const normalized = this.dataArray[i] / 255;
      sum += normalized * normalized;
    }
    
    const rms = Math.sqrt(sum / this.dataArray.length);
    
    // Adicionar à janela deslizante
    this.smoothingWindow.push(rms);
    if (this.smoothingWindow.length > this.windowSize) {
      this.smoothingWindow.shift();
    }
    
    // Retornar média da janela (suavização)
    const smoothed = this.smoothingWindow.reduce((a, b) => a + b, 0) / this.smoothingWindow.length;
    return smoothed;
  }

  /**
   * Detecta se há fala baseado em energia e frequências
   */
  private detectSpeech(energy: number): boolean {
    // Verificar energia geral
    if (energy < this.speechThreshold) {
      return false;
    }

    // Análise de frequências: fala humana geralmente está entre 85Hz e 3400Hz
    // Converter para índices do FFT
    const sampleRate = 48000; // Taxa de amostragem típica
    const nyquist = sampleRate / 2;
    const frequencyResolution = nyquist / this.analyser.frequencyBinCount;
    
    // Índices correspondentes a 85Hz - 3400Hz
    const speechStartIndex = Math.floor(85 / frequencyResolution);
    const speechEndIndex = Math.floor(3400 / frequencyResolution);
    
    let speechEnergy = 0;
    for (let i = speechStartIndex; i < Math.min(speechEndIndex, this.dataArray.length); i++) {
      speechEnergy += this.dataArray[i] / 255;
    }
    
    const speechEnergyAvg = speechEnergy / (speechEndIndex - speechStartIndex);
    
    // Considerar fala se energia nas frequências de fala for alta
    return speechEnergyAvg > this.silenceThreshold * 2;
  }

  /**
   * Inicia monitoramento de VAD
   */
  start(): void {
    if (this.isMonitoring) {
      return;
    }

    this.isMonitoring = true;
    this.silenceDuration = 0;
    this.lastSpeechTime = Date.now();
    this.smoothingWindow = [];

    const monitor = () => {
      if (!this.isMonitoring) {
        return;
      }

      const energy = this.calculateRMS();
      const hasSpeech = this.detectSpeech(energy);
      const now = Date.now();

      if (hasSpeech) {
        // Fala detectada
        this.lastSpeechTime = now;
        this.silenceDuration = 0;
        
        if (this.onSpeechDetected) {
          this.onSpeechDetected();
        }
      } else {
        // Silêncio detectado
        if (this.lastSpeechTime > 0) {
          this.silenceDuration = now - this.lastSpeechTime;
          
          // Verificar se atingiu duração mínima de silêncio
          if (this.silenceDuration >= this.minSilenceDuration) {
            if (this.onSilenceDetected) {
              this.onSilenceDetected();
              // Reset após detectar silêncio
              this.lastSpeechTime = 0;
              this.silenceDuration = 0;
            }
          }
          
          // Forçar fim de fala após duração máxima
          if (this.silenceDuration >= this.maxSilenceDuration) {
            if (this.onSilenceDetected) {
              this.onSilenceDetected();
              this.lastSpeechTime = 0;
              this.silenceDuration = 0;
            }
          }
        }
      }

      this.animationFrameId = requestAnimationFrame(monitor);
    };

    monitor();
  }

  /**
   * Para monitoramento de VAD
   */
  stop(): void {
    this.isMonitoring = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.silenceDuration = 0;
    this.lastSpeechTime = 0;
    this.smoothingWindow = [];
  }

  /**
   * Atualiza thresholds dinamicamente
   */
  updateThresholds(options: {
    silenceThreshold?: number;
    speechThreshold?: number;
    minSilenceDuration?: number;
    maxSilenceDuration?: number;
  }): void {
    if (options.silenceThreshold !== undefined) {
      this.silenceThreshold = options.silenceThreshold;
    }
    if (options.speechThreshold !== undefined) {
      this.speechThreshold = options.speechThreshold;
    }
    if (options.minSilenceDuration !== undefined) {
      this.minSilenceDuration = options.minSilenceDuration;
    }
    if (options.maxSilenceDuration !== undefined) {
      this.maxSilenceDuration = options.maxSilenceDuration;
    }
  }

  /**
   * Retorna energia atual (para visualização)
   */
  getCurrentEnergy(): number {
    return this.calculateRMS();
  }
}

