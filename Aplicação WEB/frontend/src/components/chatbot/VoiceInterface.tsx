import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, X, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ParallelTTSPlayer } from '@/utils/parallelTTS';
import './VoiceInterface.css';

interface VoiceInterfaceProps {
  onClose: () => void;
  onTranscript: (text: string) => Promise<string>; // Agora retorna a resposta
}

export function VoiceInterface({ onClose, onTranscript }: VoiceInterfaceProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [status, setStatus] = useState<'listening' | 'processing' | 'speaking'>('listening');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [processingMessage, setProcessingMessage] = useState('Pensando');
  const [isMuted, setIsMuted] = useState(false);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number>();
  const recognitionRef = useRef<any>(null);
  const silenceTimeoutRef = useRef<NodeJS.Timeout>();
  const lastTranscriptRef = useRef('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isProcessingRef = useRef(false);
  const lastSpeechTimeRef = useRef<number>(Date.now());
  const parallelTTSRef = useRef<ParallelTTSPlayer | null>(null);
  
  // Timers para debug
  const timerStartSpeech = useRef<number>(0);
  const timerEndSpeech = useRef<number>(0);
  const timerStartProcessing = useRef<number>(0);
  const timerEndProcessing = useRef<number>(0);
  const timerStartTTS = useRef<number>(0);
  const timerEndTTS = useRef<number>(0);
  const processingMessageIntervalRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    console.log('VoiceInterface montado, iniciando reconhecimento...');
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.error('SpeechRecognition não disponível');
      alert('Seu navegador não suporta reconhecimento de voz');
      onClose();
      return;
    }

    // Inicializar análise de áudio para visualização
    const initAudioAnalysis = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        
        const audioContext = new AudioContext();
        const analyser = audioContext.createAnalyser();
        const microphone = audioContext.createMediaStreamSource(stream);
        
        analyser.fftSize = 256;
        microphone.connect(analyser);
        
        audioContextRef.current = audioContext;
        analyserRef.current = analyser;
        
        // Animar nível de áudio
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateAudioLevel = () => {
          if (analyserRef.current && status === 'listening' && !isMuted) {
            analyserRef.current.getByteFrequencyData(dataArray);
            const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
            setAudioLevel(average / 255); // Normalizar 0-1
          } else if (isMuted) {
            setAudioLevel(0); // Zerar nível quando mutado
          }
          animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
        };
        updateAudioLevel();
      } catch (error) {
        console.error('Erro ao inicializar análise de áudio:', error);
      }
    };
    
    initAudioAnalysis();

    console.log('SpeechRecognition disponível, criando instância...');
    const recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    console.log('Configuração:', { lang: 'pt-BR', continuous: true, interimResults: true });

    recognition.onstart = () => {
      console.log('🎙️ [TIMER] Reconhecimento iniciado');
      timerStartSpeech.current = Date.now();
      setIsListening(true);
      setStatus('listening');
    };

    recognition.onresult = (event: any) => {
      // Ignorar transcrições se estiver processando, falando ou mutado
      if (isProcessingRef.current || isMuted) {
        console.log('⚠️ Ignorando transcrição - sistema ocupado ou mutado');
        return;
      }
      
      console.log('onresult chamado, event:', event);
      let interimTranscript = '';
      let finalTranscript = '';
      let hasFinalResult = false;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        console.log(`Resultado ${i}:`, transcript, 'isFinal:', event.results[i].isFinal);
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
          hasFinalResult = true;
        } else {
          interimTranscript += transcript;
        }
      }

      const currentTranscript = finalTranscript || interimTranscript;
      const now = Date.now();
      
      console.log('========================================');
      console.log('🎤 TRANSCRIÇÃO CAPTURADA:');
      console.log(currentTranscript);
      console.log(`⏱️ [TIMER] Tempo desde início: ${now - timerStartSpeech.current}ms`);
      console.log('========================================');
      setTranscript(currentTranscript);
      
      // Indicar que está falando
      setIsSpeaking(currentTranscript.trim().length > 0);

      // Atualizar timestamp da última fala
      lastSpeechTimeRef.current = now;

      // Atualizar última transcrição apenas se for final
      if (hasFinalResult && finalTranscript.trim()) {
        lastTranscriptRef.current = finalTranscript.trim();
        timerEndSpeech.current = now;
        console.log(`✅ [TIMER] Fala finalizada após ${timerEndSpeech.current - timerStartSpeech.current}ms`);
      }

      // Limpar timeout anterior
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }

      // Detecção melhorada de fim de fala:
      // - Resultado FINAL: processar rapidamente (400ms)
      // - Resultado interim: aguardar um pouco mais (800ms)
      if (currentTranscript.trim() && !isProcessingRef.current) {
        const delay = hasFinalResult ? 400 : 800;
        
        silenceTimeoutRef.current = setTimeout(() => {
          const silenceDetectedTime = Date.now();
          console.log(`⏱️ [TIMER] Silêncio detectado após ${delay}ms`);
          console.log(`⏱️ [TIMER] Tempo total desde início da fala: ${silenceDetectedTime - timerStartSpeech.current}ms`);
          console.log('📤 ENVIANDO TRANSCRIÇÃO:', lastTranscriptRef.current);
          setIsSpeaking(false);
          if (lastTranscriptRef.current.trim()) {
            processAndSpeak(lastTranscriptRef.current.trim());
          }
        }, delay);
      }
    };

    recognition.onerror = (event: any) => {
      // Ignorar erros comuns que não são críticos
      if (event.error === 'no-speech') {
        console.log('⚠️ Nenhuma fala detectada, continuando...');
        return;
      }
      if (event.error === 'aborted') {
        console.log('⚠️ Reconhecimento abortado (normal ao trocar de estado)');
        return;
      }
      console.error('❌ Erro no reconhecimento:', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      console.log('Reconhecimento finalizado');
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    
    try {
      console.log('Tentando iniciar reconhecimento...');
      recognition.start();
      console.log('recognition.start() chamado com sucesso');
    } catch (error) {
      console.error('Erro ao iniciar reconhecimento:', error);
      alert('Erro ao iniciar reconhecimento de voz: ' + error);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(e => console.error('Erro ao fechar AudioContext:', e));
      }
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
      if (processingMessageIntervalRef.current) {
        clearInterval(processingMessageIntervalRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.error('Erro ao parar reconhecimento:', e);
        }
      }
    };
  }, [onClose, onTranscript, status, isMuted]);

  const processAndSpeak = async (text: string) => {
    if (isProcessingRef.current) {
      console.log('⚠️ Já está processando, ignorando...');
      return;
    }

    isProcessingRef.current = true;
    timerStartProcessing.current = Date.now();
    console.log('🔄 [TIMER] Iniciando processamento:', text);
    console.log(`⏱️ [TIMER] Delay total até processamento: ${timerStartProcessing.current - timerStartSpeech.current}ms`);
    
    try {
      // Parar reconhecimento
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }

      // Processar com mensagens rotativas
      console.log('🟠 [STATUS] Mudando para PROCESSING (laranja)');
      setStatus('processing');
      const processingMessages = [
        'Pensando',
        'Buscando dados',
        'Analisando a resposta',
        'Processando informações',
        'Consultando histórico',
        'Preparando resposta'
      ];
      let messageIndex = 0;
      setProcessingMessage(processingMessages[0]);
      
      // Rotacionar mensagens a cada 1.5 segundos
      processingMessageIntervalRef.current = setInterval(() => {
        messageIndex = (messageIndex + 1) % processingMessages.length;
        setProcessingMessage(processingMessages[messageIndex]);
      }, 1500);
      
      const apiCallStart = Date.now();
      console.log('📡 [TIMER] Chamando API...');
      
      const aiResponse = await onTranscript(text);
      
      // Limpar intervalo de mensagens
      if (processingMessageIntervalRef.current) {
        clearInterval(processingMessageIntervalRef.current);
      }
      
      timerEndProcessing.current = Date.now();
      console.log('========================================');
      console.log('🤖 RESPOSTA DA API:');
      console.log(aiResponse);
      console.log(`⏱️ [TIMER] Tempo de API: ${timerEndProcessing.current - apiCallStart}ms`);
      console.log(`⏱️ [TIMER] Tempo total de processamento: ${timerEndProcessing.current - timerStartProcessing.current}ms`);
      console.log('========================================');

      // Gerar e reproduzir áudio (status mudará para speaking via callback)
      timerStartTTS.current = Date.now();
      console.log('🔊 [TIMER] Iniciando TTS...');
      
      await speakText(aiResponse);
      
      timerEndTTS.current = Date.now();
      console.log(`⏱️ [TIMER] Tempo de TTS: ${timerEndTTS.current - timerStartTTS.current}ms`);
      console.log(`⏱️ [TIMER] TEMPO TOTAL DO CICLO: ${timerEndTTS.current - timerStartSpeech.current}ms`);
      console.log('========================================');

      // IMPORTANTE: Só voltar a escutar DEPOIS que o áudio terminar completamente
      // O speakText já aguarda o áudio terminar antes de resolver a Promise
      console.log('🔄 Áudio finalizado, voltando a escutar...');
      console.log('🔵 [STATUS] Mudando para LISTENING (azul)');
      setTranscript('');
      setStatus('listening');
      isProcessingRef.current = false;
      timerStartSpeech.current = Date.now(); // Reset para próximo ciclo
      
      // Aguardar um pouco antes de reiniciar (para evitar captar o final do áudio)
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Reiniciar reconhecimento APENAS após o áudio terminar
      if (recognitionRef.current) {
        try {
          console.log('🎙️ Reiniciando reconhecimento de voz...');
          recognitionRef.current.start();
        } catch (e) {
          console.error('Erro ao reiniciar:', e);
        }
      }
    } catch (error) {
      console.error('❌ Erro ao processar:', error);
      isProcessingRef.current = false;
      setStatus('listening');
      
      // Tentar reiniciar reconhecimento mesmo em caso de erro
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          console.error('Erro ao reiniciar após erro:', e);
        }
      }
    }
  };

  const speakText = async (text: string): Promise<void> => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      
      // Sempre criar novo player com callback atualizado
      // Limpar player anterior se existir
      if (parallelTTSRef.current) {
        parallelTTSRef.current.cleanup();
      }
      
      parallelTTSRef.current = new ParallelTTSPlayer(API_URL, () => {
        // Callback chamado quando o primeiro chunk começar a tocar
        console.log('🗣️ [CALLBACK] Mudando para estado SPEAKING');
        setStatus('speaking');
      });

      const ttsApiStart = Date.now();
      console.log('🔊 [TIMER] Iniciando TTS paralelo...');
      
      // Reproduzir com sistema paralelo
      await parallelTTSRef.current.play(text);
      
      const ttsApiEnd = Date.now();
      console.log(`⏱️ [TIMER] TTS paralelo concluído em: ${ttsApiEnd - ttsApiStart}ms`);
    } catch (error) {
      console.error('❌ Erro no TTS paralelo:', error);
      throw error;
    }
  };

  const handleStop = () => {
    console.log('🛑 Encerrando conversa...');
    
    // Parar áudio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    
    // Parar TTS paralelo
    if (parallelTTSRef.current) {
      parallelTTSRef.current.cleanup();
      parallelTTSRef.current = null;
    }
    
    // Parar reconhecimento de voz
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error('Erro ao parar reconhecimento:', e);
      }
    }
    
    // Parar stream de mídia
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => {
        track.stop();
        console.log('🎤 Track de áudio parado');
      });
    }
    
    // Limpar timeouts e intervalos
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
    }
    if (processingMessageIntervalRef.current) {
      clearInterval(processingMessageIntervalRef.current);
    }
    
    // Resetar flags
    isProcessingRef.current = false;
    
    onClose();
  };

  const toggleMute = () => {
    if (!mediaStreamRef.current) return;
    
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    
    // Mutar/desmutar todos os tracks de áudio
    mediaStreamRef.current.getAudioTracks().forEach(track => {
      track.enabled = !newMutedState;
    });
    
    if (newMutedState) {
      console.log('🔇 Microfone mutado');
      setAudioLevel(0);
      setTranscript('');
      
      // Limpar timeout de silêncio se existir
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
    } else {
      console.log('🔊 Microfone desmutado');
    }
  };

  // Calcular escala e cor baseada no nível de áudio
  const scale = 1 + (audioLevel * 0.5); // Varia de 1.0 a 1.5 (mais reativo)
  const pulseIntensity = Math.min(audioLevel * 1.5, 1); // Intensidade do pulso

  return (
    <Card className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
      <div className="flex flex-col items-center gap-4">
        {/* Animação de onda sonora dinâmica e reativa */}
        <div className="relative">
          <div 
            className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${
              isMuted
                ? 'bg-gradient-to-br from-gray-400 to-gray-500 shadow-lg shadow-gray-400/50'
                : status === 'processing' 
                ? 'bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg shadow-orange-500/50' 
                : status === 'speaking'
                ? 'bg-gradient-to-br from-green-500 to-green-600 shadow-lg shadow-green-500/50'
                : 'bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg shadow-blue-500/50'
            }`}
            style={{
              transform: status === 'listening' && !isMuted ? `scale(${scale})` : 'scale(1)',
              boxShadow: status === 'listening' && audioLevel > 0.1 && !isMuted
                ? `0 0 ${20 + audioLevel * 40}px rgba(59, 130, 246, ${0.3 + audioLevel * 0.4})`
                : undefined
            }}
          >
            {/* Ondas de áudio reativas - mais intensas */}
            {status === 'listening' && audioLevel > 0.15 && !isMuted && (
              <>
                <div 
                  className="absolute inset-0 rounded-full bg-blue-400/50 animate-ping"
                  style={{ 
                    opacity: pulseIntensity,
                    animationDuration: `${1 - audioLevel * 0.3}s`
                  }}
                ></div>
                <div 
                  className="absolute rounded-full bg-blue-400/40"
                  style={{ 
                    inset: `${-8 * audioLevel}px`,
                    opacity: pulseIntensity * 0.8,
                    animation: 'pulse 0.8s ease-in-out infinite'
                  }}
                ></div>
                <div 
                  className="absolute rounded-full bg-blue-400/30" 
                  style={{ 
                    inset: `${-16 * audioLevel}px`,
                    opacity: pulseIntensity * 0.6,
                    animation: 'ping 1s ease-in-out infinite',
                    animationDelay: '0.2s'
                  }}
                ></div>
                <div 
                  className="absolute rounded-full bg-blue-400/20" 
                  style={{ 
                    inset: `${-24 * audioLevel}px`,
                    opacity: pulseIntensity * 0.4,
                    animation: 'ping 1.2s ease-in-out infinite',
                    animationDelay: '0.4s'
                  }}
                ></div>
              </>
            )}
            
            {/* Animação suave quando não está falando */}
            {status === 'listening' && audioLevel <= 0.15 && !isMuted && (
              <div className="absolute inset-0 rounded-full bg-blue-400/20 animate-pulse"></div>
            )}
            
            {/* Animação quando mutado */}
            {isMuted && (
              <div className="absolute inset-0 rounded-full bg-gray-400/20 animate-pulse"></div>
            )}
            
            {/* Animação de processamento (laranja pulsante) */}
            {status === 'processing' && (
              <>
                <div className="absolute inset-0 rounded-full bg-orange-400/50 animate-ping"></div>
                <div className="absolute inset-2 rounded-full bg-orange-400/40 animate-pulse"></div>
                <div className="absolute inset-4 rounded-full bg-orange-300/30 animate-pulse" style={{ animationDelay: '0.3s' }}></div>
              </>
            )}
            
            {/* Animação de fala (verde) */}
            {status === 'speaking' && (
              <>
                <div className="absolute inset-0 rounded-full bg-green-400/50 animate-pulse"></div>
                <div className="absolute inset-2 rounded-full bg-green-400/40 animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                <div className="absolute inset-4 rounded-full bg-green-300/30 animate-pulse" style={{ animationDelay: '0.4s' }}></div>
              </>
            )}
            
            {/* Ícones */}
            {isMuted && <MicOff className="w-16 h-16 text-white z-10" />}
            {!isMuted && status === 'listening' && <Mic className="w-16 h-16 text-white z-10" />}
            {!isMuted && status === 'processing' && <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin z-10" />}
            {!isMuted && status === 'speaking' && <Volume2 className="w-16 h-16 text-white z-10 animate-pulse" />}
          </div>
        </div>

        {/* Status com mensagens dinâmicas */}
        <div className="text-center space-y-2">
          <p className="text-lg font-semibold">
            {isMuted && '🔇 Microfone Mutado'}
            {!isMuted && status === 'listening' && '🎤 Escutando'}
            {!isMuted && status === 'processing' && '⚙️ Processando'}
            {!isMuted && status === 'speaking' && '🗣️ Falando'}
          </p>
          
          {/* Mensagem secundária com animação */}
          <p className={`text-sm transition-opacity duration-300 ${
            isMuted ? 'text-gray-500' :
            status === 'processing' ? 'text-orange-600 font-medium' : 
            status === 'speaking' ? 'text-green-600 font-medium' :
            'text-blue-600'
          }`}>
            {isMuted && 'Clique em "Desmutar" para continuar'}
            {!isMuted && status === 'listening' && audioLevel > 0.15 && (
              <span className="inline-flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                Captando sua voz...
              </span>
            )}
            {!isMuted && status === 'listening' && audioLevel <= 0.15 && 'Fale sua pergunta naturalmente'}
            {!isMuted && status === 'processing' && (
              <span className="inline-flex items-center gap-2 animate-pulse">
                <span className="inline-block w-2 h-2 bg-orange-500 rounded-full"></span>
                {processingMessage}...
              </span>
            )}
            {!isMuted && status === 'speaking' && (
              <span className="inline-flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Ouvindo a resposta...
              </span>
            )}
          </p>
          
          {/* Transcrição em tempo real */}
          {transcript && status === 'listening' && !isMuted && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 max-w-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-2">
              <p className="text-xs text-blue-600 mb-1">Você disse:</p>
              <p className="text-sm font-medium text-blue-900">"{transcript}"</p>
            </div>
          )}
          
          {/* Indicador visual de intensidade de voz */}
          {status === 'listening' && audioLevel > 0.15 && !isMuted && (
            <div className="flex items-center justify-center gap-1 mt-2">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="w-1 bg-blue-500 rounded-full transition-all duration-100"
                  style={{
                    height: `${Math.max(4, Math.min(24, audioLevel * 100 * (1 - i * 0.15)))}px`,
                    opacity: audioLevel > (i * 0.2) ? 1 : 0.3
                  }}
                ></div>
              ))}
            </div>
          )}
        </div>

        {/* Botões de controle */}
        <div className="flex gap-2 mt-2">
          <Button
            variant={isMuted ? "default" : "outline"}
            size="sm"
            onClick={toggleMute}
            className={`transition-all ${isMuted ? 'bg-gray-500 hover:bg-gray-600' : ''}`}
          >
            {isMuted ? (
              <>
                <MicOff className="w-4 h-4 mr-2" />
                Desmutar
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 mr-2" />
                Mutar
              </>
            )}
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleStop}
            className="border-red-300 text-red-600 hover:bg-red-50"
          >
            <X className="w-4 h-4 mr-2" />
            Encerrar conversa
          </Button>
        </div>
      </div>
    </Card>
  );
}
