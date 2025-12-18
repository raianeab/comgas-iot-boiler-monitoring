/**
 * Cliente para streaming de chatbot com TTS incremental
 * Começa a falar enquanto ainda recebe a resposta
 */

interface StreamingOptions {
  apiUrl: string;
  token: string;
  message: string;
  isVoiceMode: boolean;
  onChunk?: (text: string) => void;
  onComplete?: (fullText: string) => void;
  onError?: (error: Error) => void;
}

/**
 * Processa mensagem com streaming e retorna texto completo
 */
export async function processStreamingMessage(options: StreamingOptions): Promise<string> {
  const { apiUrl, token, message, isVoiceMode, onChunk, onComplete, onError } = options;
  
  return new Promise((resolve, reject) => {
    const fullText: string[] = [];
    let buffer = '';
    const minChunkSize = 20; // Mínimo de caracteres para processar TTS
    const sentenceEndRegex = /[.!?]\s+/g;
    
    fetch(`${apiUrl}/api/chatbot/message-stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ message, isVoiceMode }),
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        if (!reader) {
          throw new Error('Não foi possível obter reader do stream');
        }

        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            // Processar buffer final
            if (buffer.trim()) {
              fullText.push(buffer);
              if (onChunk) {
                onChunk(buffer);
              }
            }
            break;
          }

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                
                if (data.type === 'start') {
                  console.log('🚀 [STREAMING] Iniciando...');
                } else if (data.type === 'chunk') {
                  const text = data.text;
                  buffer += text;
                  fullText.push(text);
                  
                  // Notificar chunk recebido
                  if (onChunk) {
                    onChunk(text);
                  }
                  
                  // Se buffer for grande o suficiente e terminar em sentença, processar
                  if (buffer.length >= minChunkSize) {
                    const lastSentenceEnd = buffer.lastIndexOf('.');
                    const lastExclamation = buffer.lastIndexOf('!');
                    const lastQuestion = buffer.lastIndexOf('?');
                    const lastEnd = Math.max(lastSentenceEnd, lastExclamation, lastQuestion);
                    
                    if (lastEnd > 0 && lastEnd > buffer.length - 50) {
                      // Enviar sentença completa para TTS incremental
                      const sentence = buffer.substring(0, lastEnd + 1);
                      buffer = buffer.substring(lastEnd + 1).trim();
                      
                      // onChunk já foi chamado, então aqui podemos processar TTS incremental se necessário
                    }
                  }
                } else if (data.type === 'end') {
                  console.log('✅ [STREAMING] Completo');
                  const completeText = fullText.join('');
                  if (onComplete) {
                    onComplete(completeText);
                  }
                  resolve(completeText);
                  return;
                } else if (data.type === 'chart') {
                  // Gráfico - retornar como JSON
                  resolve(JSON.stringify({ type: 'chart', data: data.data }));
                  return;
                } else if (data.type === 'error') {
                  const error = new Error(data.error || 'Erro desconhecido');
                  if (onError) {
                    onError(error);
                  }
                  reject(error);
                  return;
                }
              } catch (e) {
                console.error('Erro ao parsear chunk:', e);
              }
            }
          }
        }
      })
      .catch((error) => {
        console.error('Erro no streaming:', error);
        if (onError) {
          onError(error);
        }
        reject(error);
      });
  });
}

/**
 * Processa streaming com TTS incremental
 * Começa a falar enquanto ainda recebe a resposta
 */
export async function processStreamingWithIncrementalTTS(
  options: StreamingOptions & {
    ttsPlayer: any; // ParallelTTSPlayer
    onTTSStart?: () => void;
  }
): Promise<string> {
  const { ttsPlayer, onTTSStart, ...streamOptions } = options;
  
  const sentences: string[] = [];
  let currentSentence = '';
  let hasStartedTTS = false;
  const minCharsBeforeStart = 50; // Mínimo de caracteres antes de começar TTS
  
  return processStreamingMessage({
    ...streamOptions,
    onChunk: (text: string) => {
      if (streamOptions.onChunk) {
        streamOptions.onChunk(text);
      }
      
      currentSentence += text;
      
      // Detectar fim de sentença
      const sentenceEnd = /[.!?]\s+/.exec(currentSentence);
      if (sentenceEnd) {
        const sentence = currentSentence.substring(0, sentenceEnd.index + 1).trim();
        const remaining = currentSentence.substring(sentenceEnd.index + sentenceEnd[0].length);
        
        if (sentence) {
          sentences.push(sentence);
          currentSentence = remaining;
          
          // Se já temos caracteres suficientes, começar TTS
          const totalChars = sentences.join(' ').length;
          if (!hasStartedTTS && totalChars >= minCharsBeforeStart && ttsPlayer) {
            hasStartedTTS = true;
            console.log('🎤 [TTS INCREMENTAL] Começando a falar...');
            if (onTTSStart) {
              onTTSStart();
            }
            
            // Reproduzir sentenças acumuladas
            ttsPlayer.play(sentences.join(' ')).catch((err: any) => {
              console.error('Erro no TTS incremental:', err);
            });
          } else if (hasStartedTTS && ttsPlayer) {
            // Adicionar nova sentença ao TTS
            // Nota: ParallelTTSPlayer precisa ser modificado para suportar adicionar chunks dinamicamente
            // Por enquanto, vamos aguardar a resposta completa
          }
        }
      }
    },
    onComplete: (fullText: string) => {
      if (streamOptions.onComplete) {
        streamOptions.onComplete(fullText);
      }
      
      // Se ainda não começou TTS, começar agora
      if (!hasStartedTTS && ttsPlayer) {
        console.log('🎤 [TTS] Reproduzindo resposta completa...');
        if (onTTSStart) {
          onTTSStart();
        }
        ttsPlayer.play(fullText).catch((err: any) => {
          console.error('Erro no TTS:', err);
        });
      } else if (hasStartedTTS && currentSentence.trim()) {
        // Reproduzir sentença restante
        if (ttsPlayer && currentSentence.trim()) {
          ttsPlayer.play(currentSentence.trim()).catch((err: any) => {
            console.error('Erro no TTS final:', err);
          });
        }
      }
    },
    onError: streamOptions.onError,
  });
}

