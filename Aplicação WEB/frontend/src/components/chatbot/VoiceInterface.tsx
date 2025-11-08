import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, X, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ParallelTTSPlayer } from '@/utils/parallelTTS';
import { VoiceActivityDetector } from '@/utils/vad';
import { processStreamingMessage } from '@/utils/streamingChatbot';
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
  const vadRef = useRef<VoiceActivityDetector | null>(null);
  
  // Timers para debug
  const timerStartSpeech = useRef<number>(0);
  const timerEndSpeech = useRef<number>(0);
  const timerStartProcessing = useRef<number>(0);
  const timerEndProcessing = useRef<number>(0);
  const timerStartTTS = useRef<number>(0);
  const timerEndTTS = useRef<number>(0);
  const processingMessageIntervalRef = useRef<NodeJS.Timeout>();
  
  // Refs para acessar estados dentro de callbacks sem dependências
  const statusRef = useRef(status);
  const isMutedRef = useRef(isMuted);
  const hasTranscriptToSend = useRef(false);
  
  // Atualizar refs quando estados mudarem
  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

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
        
        // Inicializar VAD (Voice Activity Detection) para detecção rápida de silêncio
        if (!vadRef.current && analyserRef.current) {
          vadRef.current = new VoiceActivityDetector(analyserRef.current, {
            silenceThreshold: 0.015, // Mais sensível
            speechThreshold: 0.03,
            minSilenceDuration: 500, // 500ms de silêncio para detectar fim de fala (mais rápido)
            maxSilenceDuration: 1500, // Máximo 1.5s antes de forçar
            onSilenceDetected: () => {
              // Silêncio detectado pelo VAD
              // ✅ VERIFICAR MÚLTIPLAS CONDIÇÕES para evitar disparos múltiplos
              if (isProcessingRef.current || 
                  isMutedRef.current || 
                  statusRef.current !== 'listening' ||
                  hasTranscriptToSend.current) {
                console.log('⚠️ [VAD] Silêncio ignorado - sistema ocupado ou flag ativa');
                return;
              }
              
              const transcript = lastTranscriptRef.current.trim();
              if (transcript) {
                // ✅ MARCAR IMEDIATAMENTE antes de processar
                hasTranscriptToSend.current = true;
                console.log('🔇 [VAD] Silêncio detectado, enviando:', transcript);
                
                // ✅ SEM DELAY - processar imediatamente (VAD já esperou o tempo necessário)
                processAndSpeak(transcript);
              }
            },
            onSpeechDetected: () => {
              // Fala detectada - resetar flag
              if (hasTranscriptToSend.current && statusRef.current === 'listening') {
                hasTranscriptToSend.current = false;
              }
            }
          });
        }
        
        // Animar nível de áudio - mais responsivo e dinâmico
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        let lastAudioLevel = 0;
        
        const updateAudioLevel = () => {
          // Usar refs para acessar estado atual sem dependências
          const currentStatus = statusRef.current;
          const currentMuted = isMutedRef.current;
          
          if (analyserRef.current && currentStatus === 'listening' && !currentMuted) {
            analyserRef.current.getByteFrequencyData(dataArray);
            
            // Calcular média ponderada para suavizar
            const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
            const normalized = average / 255; // Normalizar 0-1
            
            // Aplicar suavização exponencial para transições mais suaves
            // Mas manter responsividade para mudanças rápidas
            const smoothingFactor = 0.3; // 0-1: menor = mais suave, maior = mais responsivo
            const smoothedLevel = lastAudioLevel * (1 - smoothingFactor) + normalized * smoothingFactor;
            
            // Amplificar níveis baixos para melhor visualização
            const amplified = Math.min(1, smoothedLevel * 1.5);
            
            setAudioLevel(amplified);
            lastAudioLevel = amplified;
          } else if (currentMuted || currentStatus !== 'listening') {
            // Decaimento suave quando mutado ou em outro estado
            if (lastAudioLevel > 0.01) {
              lastAudioLevel *= 0.9;
              setAudioLevel(lastAudioLevel);
            } else {
              setAudioLevel(0);
            }
          }
          
          animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
        };
        updateAudioLevel();
        
        // Iniciar VAD quando começar a escutar
        if (vadRef.current && statusRef.current === 'listening') {
          vadRef.current.start();
        }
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
      
      // ✅ RESETAR TODAS AS FLAGS ao iniciar reconhecimento
      hasTranscriptToSend.current = false;
      lastTranscriptRef.current = '';
      setTranscript('');
      
      // Iniciar VAD quando reconhecimento começar
      if (vadRef.current && analyserRef.current) {
        vadRef.current.start();
      }
    };

    recognition.onresult = (event: any) => {
      // Ignorar transcrições se estiver processando, falando, mutado ou já tiver transcrição para enviar
      if (isProcessingRef.current || isMuted || hasTranscriptToSend.current) {
        console.log('⚠️ Ignorando transcrição - sistema ocupado, mutado ou já processando');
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

      // ✅ Limpar timeout anterior SEMPRE
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = undefined;
      }

      // Detecção melhorada de fim de fala:
      // VAD já detecta silêncio rapidamente, mas manter fallback com timeouts mais curtos
      // - Resultado FINAL: processar muito rapidamente (200ms)
      // - Resultado interim: aguardar um pouco (400ms)
      if (currentTranscript.trim() && !isProcessingRef.current && !hasTranscriptToSend.current) {
        const delay = hasFinalResult ? 200 : 400;
        
        silenceTimeoutRef.current = setTimeout(() => {
          const transcript = lastTranscriptRef.current.trim();
          
          // ✅ VERIFICAR NOVAMENTE antes de processar (evita race conditions)
          if (transcript && !hasTranscriptToSend.current && !isProcessingRef.current) {
            hasTranscriptToSend.current = true;
            const silenceDetectedTime = Date.now();
            console.log(`⏱️ [TIMER] Silêncio detectado após ${delay}ms (fallback)`);
            console.log(`⏱️ [TIMER] Tempo total desde início da fala: ${silenceDetectedTime - timerStartSpeech.current}ms`);
            console.log('📤 ENVIANDO TRANSCRIÇÃO:', transcript);
            setIsSpeaking(false);
            processAndSpeak(transcript);
          } else {
            console.log('⚠️ [TIMER] Timeout ignorado - já está processando ou flag ativa');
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
      if (vadRef.current) {
        vadRef.current.stop();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.error('Erro ao parar reconhecimento:', e);
        }
      }
    };
  }, [onClose, onTranscript]);

  /**
   * Processa mensagem com streaming (mais rápido) ou fallback para método normal
   */
  const processStreamingMessageWithFallback = async (text: string): Promise<string> => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Token não encontrado');
      }

      // Tentar streaming primeiro
      return await processStreamingMessage({
        apiUrl: API_URL,
        token,
        message: text,
        isVoiceMode: true,
        onChunk: (chunk) => {
          // Opcional: atualizar UI com chunks em tempo real
          console.log('📦 [STREAMING] Chunk recebido:', chunk.substring(0, 50));
        },
      });
    } catch (error) {
      console.error('❌ Erro no streaming, usando fallback:', error);
      // Fallback para método normal
      return await onTranscript(text);
    }
  };

  const processAndSpeak = async (text: string) => {
    // ✅ VERIFICAR se já está processando OU se flag está ativa
    if (isProcessingRef.current) {
      console.log('⚠️ Já está processando, ignorando...');
      return;
    }

    // ✅ MARCAR IMEDIATAMENTE que estamos processando
    isProcessingRef.current = true;
    timerStartProcessing.current = Date.now();
    console.log('🔄 [TIMER] Iniciando processamento:', text);
    console.log(`⏱️ [TIMER] Delay total até processamento: ${timerStartProcessing.current - timerStartSpeech.current}ms`);
    
    try {
      // ✅ PARAR RECONHECIMENTO E VAD IMEDIATAMENTE
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.log('⚠️ Reconhecimento já estava parado');
        }
      }
      if (vadRef.current) {
        vadRef.current.stop();
      }
      
      // ✅ LIMPAR TODOS OS TIMEOUTS PENDENTES
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = undefined;
      }

      // Processar com mensagens rotativas (simulando pensamento)
      console.log('🟠 [STATUS] Mudando para PROCESSING (laranja)');
      setStatus('processing');
      const processingMessages = [
        '💭 Pensando...',
        '🔍 Analisando dados...',
        '📊 Consultando histórico...',
        '🤔 Processando informações...',
        '💡 Preparando resposta...',
        '⚙️ Buscando informações...'
      ];
      let messageIndex = 0;
      setProcessingMessage(processingMessages[0]);
      
      // Rotacionar mensagens a cada 1.2 segundos (mais dinâmico)
      processingMessageIntervalRef.current = setInterval(() => {
        messageIndex = (messageIndex + 1) % processingMessages.length;
        setProcessingMessage(processingMessages[messageIndex]);
      }, 1200);
      
      const apiCallStart = Date.now();
      console.log('📡 [TIMER] Chamando API com streaming...');
      
      // Usar streaming para reduzir latência
      const aiResponse = await processStreamingMessageWithFallback(text);
      
      // Atualizar mensagem de processamento com preview do texto (se streaming estiver ativo)
      // Isso simula "pensamento em tempo real"
      if (aiResponse.length > 0 && aiResponse.length < 100) {
        // Se a resposta for curta, mostrar preview
        setProcessingMessage(`💭 ${aiResponse.substring(0, 50)}...`);
      }
      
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
      
      // ✅ LIMPAR ESTADO COMPLETAMENTE
      setTranscript('');
      setStatus('listening');
      isProcessingRef.current = false;
      hasTranscriptToSend.current = false;
      lastTranscriptRef.current = '';
      timerStartSpeech.current = Date.now(); // Reset para próximo ciclo
      
      // ✅ AUMENTAR DELAY para 800ms (evita captar resíduos de áudio)
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Reiniciar reconhecimento APENAS após o áudio terminar
      if (recognitionRef.current) {
        try {
          console.log('🎙️ Reiniciando reconhecimento de voz...');
          recognitionRef.current.start(); // Isso vai chamar onstart que reseta flags novamente
          // VAD será reiniciado automaticamente no onstart
        } catch (e) {
          console.error('Erro ao reiniciar:', e);
          // Se falhar, tentar novamente após 1 segundo
          setTimeout(() => {
            try {
              recognitionRef.current?.start();
            } catch (e2) {
              console.error('Erro ao reiniciar (segunda tentativa):', e2);
            }
          }, 1000);
        }
      }
    } catch (error) {
      console.error('❌ Erro ao processar:', error);
      
      // ✅ RESETAR TUDO em caso de erro
      isProcessingRef.current = false;
      hasTranscriptToSend.current = false;
      lastTranscriptRef.current = '';
      setStatus('listening');
      
      // Tentar reiniciar reconhecimento mesmo em caso de erro
      if (recognitionRef.current) {
        try {
          await new Promise(resolve => setTimeout(resolve, 500));
          recognitionRef.current.start();
        } catch (e) {
          console.error('Erro ao reiniciar após erro:', e);
        }
      }
    }
  };

  const speakText = async (text: string): Promise<void> => {
    // Ref para cancelar timeout se componente for desmontado
    const timeoutRef = { current: null as NodeJS.Timeout | null };
    
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      
      // Sempre criar novo player com callback atualizado
      // Limpar player anterior se existir
      if (parallelTTSRef.current) {
        parallelTTSRef.current.cleanup();
      }
      
      parallelTTSRef.current = new ParallelTTSPlayer(API_URL, () => {
        // Callback chamado quando o áudio REALMENTE começar a tocar
        // (não quando o chunk fica pronto, mas quando o play() é executado)
        console.log('🗣️ [CALLBACK] Áudio começou a tocar, mudando para estado SPEAKING');
        
        // Limpar timeout anterior se existir
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        
        // Mudar para speaking imediatamente (sem delay artificial)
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
      
      // Limpar timeout se houver erro
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      
      // Voltar para listening em caso de erro
      setStatus('listening');
      throw error;
    } finally {
      // Garantir que timeout seja limpo
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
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

  // Calcular escala e cor baseada no nível de áudio (mais reativo)
  const scale = 1 + (audioLevel * 0.6); // Varia de 1.0 a 1.6 (mais dinâmico)
  const pulseIntensity = Math.min(audioLevel * 2, 1); // Intensidade do pulso aumentada
  const glowIntensity = Math.min(audioLevel * 1.5, 1); // Intensidade do brilho

  // Cores dinâmicas baseadas no estado
  const getCircleColors = () => {
    if (isMuted) {
      return {
        gradient: 'from-gray-400 to-gray-500',
        shadow: 'shadow-gray-400/50',
        glow: 'rgba(156, 163, 175, 0.4)',
      };
    }
    
    switch (status) {
      case 'processing':
        return {
          gradient: 'from-orange-500 to-orange-600',
          shadow: 'shadow-orange-500/50',
          glow: 'rgba(249, 115, 22, 0.5)',
        };
      case 'speaking':
        return {
          gradient: 'from-green-500 to-green-600',
          shadow: 'shadow-green-500/50',
          glow: 'rgba(34, 197, 94, 0.5)',
        };
      case 'listening':
      default:
        return {
          gradient: 'from-blue-500 to-blue-600',
          shadow: 'shadow-blue-500/50',
          glow: 'rgba(59, 130, 246, 0.5)',
        };
    }
  };

  const colors = getCircleColors();

  return (
    <Card className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
      <div className="flex flex-col items-center gap-4">
        {/* Animação de onda sonora dinâmica e reativa */}
        <div className="relative">
          <div 
            className={`voice-circle w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 ease-out ${
              isMuted
                ? `bg-gradient-to-br ${colors.gradient} shadow-lg ${colors.shadow}`
                : status === 'processing' 
                ? `bg-gradient-to-br ${colors.gradient} shadow-lg ${colors.shadow} voice-circle-processing`
                : status === 'speaking'
                ? `bg-gradient-to-br ${colors.gradient} shadow-lg ${colors.shadow} voice-circle-speaking`
                : `bg-gradient-to-br ${colors.gradient} shadow-lg ${colors.shadow} voice-circle-listening`
            }`}
            style={{
              transform: status === 'listening' && !isMuted 
                ? `scale(${scale})` 
                : status === 'processing'
                ? 'scale(1.05)'
                : status === 'speaking'
                ? 'scale(1.02)'
                : 'scale(1)',
              boxShadow: status === 'listening' && audioLevel > 0.05 && !isMuted
                ? `0 0 ${30 + audioLevel * 60}px ${colors.glow}, 0 0 ${15 + audioLevel * 30}px rgba(59, 130, 246, ${0.4 + glowIntensity * 0.3})`
                : status !== 'listening' && !isMuted
                ? `0 0 40px ${colors.glow}, 0 0 20px ${colors.glow}`
                : undefined,
              transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            {/* Ondas de áudio reativas - mais suaves e menos frequentes */}
            {status === 'listening' && audioLevel > 0.1 && !isMuted && (
              <>
                {/* Onda primária - mais próxima do círculo */}
                <div 
                  className="absolute rounded-full bg-blue-400/50 voice-wave"
                  style={{ 
                    inset: `${-12 * (1 + audioLevel)}px`,
                    opacity: pulseIntensity * 0.7,
                    animationDuration: `${2.5 - audioLevel * 0.5}s`,
                    transition: 'all 0.2s ease-out',
                  }}
                ></div>
                {/* Onda secundária */}
                <div 
                  className="absolute rounded-full bg-blue-400/35 voice-wave"
                  style={{ 
                    inset: `${-20 * (1 + audioLevel * 0.8)}px`,
                    opacity: pulseIntensity * 0.5,
                    animationDuration: `${2.8 - audioLevel * 0.6}s`,
                    animationDelay: '0.3s',
                    transition: 'all 0.2s ease-out',
                  }}
                ></div>
                {/* Onda terciária */}
                <div 
                  className="absolute rounded-full bg-blue-400/25 voice-wave" 
                  style={{ 
                    inset: `${-28 * (1 + audioLevel * 0.6)}px`,
                    opacity: pulseIntensity * 0.3,
                    animationDuration: `${3.2 - audioLevel * 0.7}s`,
                    animationDelay: '0.6s',
                    transition: 'all 0.2s ease-out',
                  }}
                ></div>
                {/* Pulso interno - mais suave */}
                <div 
                  className="absolute inset-2 rounded-full bg-blue-300/30"
                  style={{ 
                    opacity: pulseIntensity * 0.4,
                    animation: 'pulse 2s ease-in-out infinite',
                    transition: 'opacity 0.2s ease-out',
                  }}
                ></div>
              </>
            )}
            
            {/* Animação suave quando escutando mas sem áudio detectado */}
            {status === 'listening' && audioLevel <= 0.1 && !isMuted && (
              <div 
                className="absolute inset-0 rounded-full bg-blue-400/25 animate-pulse"
                style={{
                  animationDuration: '2s',
                  transition: 'opacity 0.3s ease-out',
                }}
              ></div>
            )}
            
            {/* Animação quando mutado */}
            {isMuted && (
              <div 
                className="absolute inset-0 rounded-full bg-gray-400/20 animate-pulse"
                style={{
                  animationDuration: '2s',
                }}
              ></div>
            )}
            
            {/* Animação de processamento (laranja pulsante e rotativa) - mais suave */}
            {status === 'processing' && (
              <>
                {/* Onda externa */}
                <div 
                  className="absolute rounded-full bg-orange-400/40 voice-wave"
                  style={{ 
                    inset: '-16px',
                    animationDuration: '2.5s',
                  }}
                ></div>
                {/* Pulso interno */}
                <div 
                  className="absolute inset-2 rounded-full bg-orange-400/40 animate-pulse"
                  style={{ 
                    animationDuration: '3s',
                  }}
                ></div>
                {/* Pulso médio */}
                <div 
                  className="absolute inset-4 rounded-full bg-orange-300/30 animate-pulse" 
                  style={{ 
                    animationDelay: '0.5s',
                    animationDuration: '3.2s',
                  }}
                ></div>
              </>
            )}
            
            {/* Animação de fala (verde com ondas expansivas) - mais suave */}
            {status === 'speaking' && (
              <>
                {/* Onda externa principal */}
                <div 
                  className="absolute rounded-full bg-green-400/40 voice-wave"
                  style={{ 
                    inset: '-16px',
                    animationDuration: '2.5s',
                  }}
                ></div>
                {/* Onda externa secundária */}
                <div 
                  className="absolute rounded-full bg-green-400/25 voice-wave"
                  style={{ 
                    inset: '-24px',
                    animationDuration: '3s',
                    animationDelay: '0.5s',
                  }}
                ></div>
                {/* Pulso interno principal */}
                <div 
                  className="absolute inset-2 rounded-full bg-green-400/40 animate-pulse" 
                  style={{ 
                    animationDuration: '3.5s',
                  }}
                ></div>
                {/* Pulso médio */}
                <div 
                  className="absolute inset-4 rounded-full bg-green-300/30 animate-pulse" 
                  style={{ 
                    animationDelay: '0.4s',
                    animationDuration: '3.8s',
                  }}
                ></div>
              </>
            )}
            
            {/* Ícones */}
            {isMuted && <MicOff className="w-16 h-16 text-white z-10" />}
            {!isMuted && status === 'listening' && <Mic className="w-16 h-16 text-white z-10" />}
            {!isMuted && status === 'processing' && (
              <div 
                className="w-16 h-16 border-4 border-white border-t-transparent rounded-full z-10" 
                style={{ 
                  animation: 'spin 2s linear infinite' 
                }}
              />
            )}
            {!isMuted && status === 'speaking' && (
              <Volume2 
                className="w-16 h-16 text-white z-10" 
                style={{ 
                  animation: 'pulse 3s ease-in-out infinite' 
                }}
              />
            )}
          </div>
        </div>

        {/* Status com mensagens dinâmicas */}
        <div className="text-center space-y-2">
          <p className={`text-lg font-semibold transition-all duration-500 ${
            isMuted ? 'text-gray-600' :
            status === 'processing' ? 'text-orange-600' : 
            status === 'speaking' ? 'text-green-600' :
            'text-blue-600'
          }`}>
            {isMuted && '🔇 Microfone Mutado'}
            {!isMuted && status === 'listening' && '🎤 Escutando'}
            {!isMuted && status === 'processing' && '⚙️ Aguardando Resposta'}
            {!isMuted && status === 'speaking' && '🗣️ Reproduzindo Resposta'}
          </p>
          
          {/* Mensagem secundária com animação suave */}
          <p className={`text-sm transition-all duration-500 processing-message ${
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
          
          {/* Indicador visual de intensidade de voz - mais responsivo */}
          {status === 'listening' && !isMuted && (
            <div className="flex items-center justify-center gap-1.5 mt-2 h-8">
              {[...Array(7)].map((_, i) => {
                const barHeight = Math.max(4, Math.min(32, (audioLevel * 120) * (1 - i * 0.12)));
                const shouldAnimate = audioLevel > (i * 0.15);
                return (
                  <div
                    key={i}
                    className="w-1.5 bg-gradient-to-t from-blue-600 to-blue-400 rounded-full transition-all duration-75 ease-out"
                    style={{
                      height: `${barHeight}px`,
                      opacity: shouldAnimate ? 0.8 + (audioLevel * 0.2) : 0.2,
                      transform: shouldAnimate ? 'scaleY(1)' : 'scaleY(0.5)',
                      boxShadow: shouldAnimate 
                        ? `0 0 ${4 + audioLevel * 8}px rgba(59, 130, 246, ${0.5 + audioLevel * 0.3})`
                        : 'none',
                    }}
                  ></div>
                );
              })}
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
