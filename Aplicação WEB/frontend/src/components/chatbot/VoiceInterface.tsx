import { useEffect, useRef, useState } from 'react';
import { Mic, X, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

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
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number>();
  const recognitionRef = useRef<any>(null);
  const silenceTimeoutRef = useRef<NodeJS.Timeout>();
  const lastTranscriptRef = useRef('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isProcessingRef = useRef(false);
  const lastSpeechTimeRef = useRef<number>(Date.now());
  
  // Timers para debug
  const timerStartSpeech = useRef<number>(0);
  const timerEndSpeech = useRef<number>(0);
  const timerStartProcessing = useRef<number>(0);
  const timerEndProcessing = useRef<number>(0);
  const timerStartTTS = useRef<number>(0);
  const timerEndTTS = useRef<number>(0);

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
          if (analyserRef.current && status === 'listening') {
            analyserRef.current.getByteFrequencyData(dataArray);
            const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
            setAudioLevel(average / 255); // Normalizar 0-1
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
      // Ignorar transcrições se estiver processando ou falando
      if (isProcessingRef.current) {
        console.log('⚠️ Ignorando transcrição - sistema ocupado');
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

      // Se tiver resultado FINAL, processar mais rápido (600ms)
      // Se for apenas interim, aguardar um pouco mais (1000ms)
      if (currentTranscript.trim() && !isProcessingRef.current) {
        const delay = hasFinalResult ? 600 : 1000;
        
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
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(e => console.error('Erro ao fechar AudioContext:', e));
      }
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.error('Erro ao parar reconhecimento:', e);
        }
      }
    };
  }, [onClose, onTranscript, status]);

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

      // Processar
      setStatus('processing');
      const apiCallStart = Date.now();
      console.log('📡 [TIMER] Chamando API...');
      
      const aiResponse = await onTranscript(text);
      
      timerEndProcessing.current = Date.now();
      console.log('========================================');
      console.log('🤖 RESPOSTA DA API:');
      console.log(aiResponse);
      console.log(`⏱️ [TIMER] Tempo de API: ${timerEndProcessing.current - apiCallStart}ms`);
      console.log(`⏱️ [TIMER] Tempo total de processamento: ${timerEndProcessing.current - timerStartProcessing.current}ms`);
      console.log('========================================');

      // Gerar e reproduzir áudio (mudar status para speaking)
      setStatus('speaking');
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
    return new Promise(async (resolve, reject) => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
        
        const ttsApiStart = Date.now();
        console.log('🔊 [TIMER] Chamando Gemini TTS API...');
        
        const response = await fetch(`${API_URL}/api/gemini-tts/generate-speech`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });

        const ttsApiEnd = Date.now();
        console.log(`⏱️ [TIMER] Tempo de chamada TTS API: ${ttsApiEnd - ttsApiStart}ms`);

        if (!response.ok) {
          const errorData = await response.json();
          console.error('❌ Erro da API:', errorData);
          
          // Se for rate limit (429), usar fallback
          if (response.status === 429) {
            console.log('⚠️ Rate limit atingido, usando voz do navegador como fallback');
            return useBrowserTTS(text, resolve, reject);
          }
          
          throw new Error('Erro ao gerar áudio');
        }

        const blobStart = Date.now();
        const audioBlob = await response.blob();
        console.log(`⏱️ [TIMER] Tempo para criar blob: ${Date.now() - blobStart}ms`);
        
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        audioRef.current = audio;

        const playStart = Date.now();
        console.log('▶️ [TIMER] Iniciando reprodução de áudio Gemini...');

        audio.onended = () => {
          const playEnd = Date.now();
          console.log(`✅ [TIMER] Áudio finalizado após ${playEnd - playStart}ms de reprodução`);
          URL.revokeObjectURL(audioUrl);
          audioRef.current = null;
          resolve();
        };

        audio.onerror = (e) => {
          console.error('❌ Erro ao reproduzir:', e);
          URL.revokeObjectURL(audioUrl);
          audioRef.current = null;
          // Tentar fallback
          console.log('⚠️ Erro ao reproduzir, usando voz do navegador');
          useBrowserTTS(text, resolve, reject);
        };

        await audio.play();
      } catch (error) {
        console.error('❌ Erro no speakText:', error);
        // Tentar fallback
        console.log('⚠️ Usando voz do navegador como fallback');
        useBrowserTTS(text, resolve, reject);
      }
    });
  };

  const useBrowserTTS = (text: string, resolve: () => void, reject: (error: any) => void) => {
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';
      utterance.rate = 1.0;
      
      utterance.onend = () => {
        console.log('✅ Voz do navegador finalizada');
        resolve();
      };
      
      utterance.onerror = (e) => {
        console.error('❌ Erro na voz do navegador:', e);
        reject(e);
      };
      
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      reject(error);
    }
  };

  const handleStop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    onClose();
  };

  // Calcular escala baseada no nível de áudio
  const scale = 1 + (audioLevel * 0.3); // Varia de 1.0 a 1.3

  return (
    <Card className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
      <div className="flex flex-col items-center gap-4">
        {/* Animação de onda sonora dinâmica */}
        <div className="relative">
          <div 
            className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-150 ${
              status === 'processing' 
                ? 'bg-gradient-to-br from-orange-500 to-orange-600' 
                : 'bg-gradient-to-br from-primary to-primary/60'
            }`}
            style={{
              transform: status === 'listening' ? `scale(${scale})` : 'scale(1)',
            }}
          >
            {/* Ondas de áudio reativas */}
            {status === 'listening' && audioLevel > 0.1 && (
              <>
                <div 
                  className="absolute inset-0 rounded-full bg-primary/40 animate-ping"
                  style={{ opacity: audioLevel }}
                ></div>
                <div 
                  className="absolute rounded-full bg-primary/30 animate-pulse"
                  style={{ 
                    inset: `${8 * (1 - audioLevel)}px`,
                    opacity: audioLevel * 0.8 
                  }}
                ></div>
                <div 
                  className="absolute rounded-full bg-primary/20 animate-ping" 
                  style={{ 
                    inset: `${16 * (1 - audioLevel)}px`,
                    animationDelay: '0.2s',
                    opacity: audioLevel * 0.6
                  }}
                ></div>
              </>
            )}
            
            {/* Animação suave quando não está falando */}
            {status === 'listening' && audioLevel <= 0.1 && (
              <div className="absolute inset-0 rounded-full bg-primary/20 animate-pulse"></div>
            )}
            
            {/* Animação de processamento (laranja) */}
            {status === 'processing' && (
              <>
                <div className="absolute inset-0 rounded-full bg-orange-400/40 animate-ping"></div>
                <div className="absolute inset-2 rounded-full bg-orange-400/30 animate-pulse"></div>
              </>
            )}
            
            {/* Animação de fala */}
            {status === 'speaking' && (
              <>
                <div className="absolute inset-0 rounded-full bg-primary/40 animate-pulse"></div>
                <div className="absolute inset-2 rounded-full bg-primary/30 animate-pulse" style={{ animationDelay: '0.3s' }}></div>
              </>
            )}
            
            {/* Ícones */}
            {status === 'listening' && <Mic className="w-16 h-16 text-white z-10" />}
            {status === 'processing' && <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin z-10" />}
            {status === 'speaking' && <Volume2 className="w-16 h-16 text-white z-10 animate-pulse" />}
          </div>
        </div>

        {/* Status */}
        <div className="text-center space-y-2">
          <p className="text-lg font-semibold">
            {status === 'listening' && '🎤 Escutando...'}
            {status === 'processing' && '⚙️ Processando...'}
            {status === 'speaking' && '🗣️ Falando...'}
          </p>
          
          <p className="text-xs text-muted-foreground">
            {status === 'listening' && audioLevel > 0.1 && 'Captando sua voz...'}
            {status === 'listening' && audioLevel <= 0.1 && 'Fale sua pergunta naturalmente'}
            {status === 'processing' && 'Analisando sua pergunta...'}
            {status === 'speaking' && 'Ouvindo a resposta...'}
          </p>
          
          {transcript && status === 'listening' && (
            <div className="bg-primary/10 rounded-lg p-3 max-w-md">
              <p className="text-xs text-muted-foreground mb-1">Você disse:</p>
              <p className="text-sm font-medium">"{transcript}"</p>
            </div>
          )}
        </div>

        {/* Botão de fechar */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleStop}
          className="mt-2"
        >
          <X className="w-4 h-4 mr-2" />
          Encerrar conversa
        </Button>
      </div>
    </Card>
  );
}
