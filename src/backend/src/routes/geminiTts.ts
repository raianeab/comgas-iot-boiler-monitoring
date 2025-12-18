import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { chatbotLimiter } from '../middleware/rateLimitMiddleware';
// Node.js 18+ tem fetch nativo, não precisa de node-fetch

const router = Router();

// Múltiplas chaves de API para distribuir requisições (até 8 chaves)
const TTS_API_KEYS = [
  process.env.GOOGLE_TTS_API_KEY,
  process.env.GOOGLE_TTS_API_KEY_2,
  process.env.GOOGLE_TTS_API_KEY_3,
  process.env.GOOGLE_TTS_API_KEY_4,
  process.env.GOOGLE_TTS_API_KEY_5,
  process.env.GOOGLE_TTS_API_KEY_6,
  process.env.GOOGLE_TTS_API_KEY_7,
  process.env.GOOGLE_TTS_API_KEY_8,
].filter(Boolean) as string[];

if (TTS_API_KEYS.length === 0 && process.env.GOOGLE_API_KEY) {
  TTS_API_KEYS.push(process.env.GOOGLE_API_KEY);
}

let currentKeyIndex = 0;

// Função para obter próxima chave (round-robin)
function getNextApiKey(): string {
  if (TTS_API_KEYS.length === 0) {
    throw new Error('Nenhuma chave TTS configurada');
  }
  const key = TTS_API_KEYS[currentKeyIndex];
  currentKeyIndex = (currentKeyIndex + 1) % TTS_API_KEYS.length;
  return key;
}

// Função para converter PCM para WAV
function pcmToWav(pcmBuffer: Buffer, sampleRate: number, channels: number, bitDepth: number): Buffer {
  const blockAlign = channels * (bitDepth / 8);
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcmBuffer.length;
  const headerSize = 44;
  const fileSize = headerSize + dataSize - 8;

  const header = Buffer.alloc(headerSize);

  // RIFF header
  header.write('RIFF', 0);
  header.writeUInt32LE(fileSize, 4);
  header.write('WAVE', 8);

  // fmt chunk
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // fmt chunk size
  header.writeUInt16LE(1, 20); // audio format (1 = PCM)
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitDepth, 34);

  // data chunk
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

// Endpoint para gerar áudio com Gemini TTS (SEM autenticação)
router.post('/generate-speech', authenticateToken, chatbotLimiter, async (req, res) => {
  try {
    const { text, voiceName } = req.body;

    if (!text || typeof text !== 'string') {
      console.log('❌ Texto inválido');
      return res.status(400).json({ error: 'Texto é obrigatório' });
    }

    // Obter próxima chave disponível
    const apiKey = getNextApiKey();
    console.log(`🔊 Gerando áudio com Gemini TTS (usando chave ${currentKeyIndex}/${TTS_API_KEYS.length})...`);
    console.log('📝 Texto:', text.substring(0, 100) + '...');

    const apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent';

    let requestBody: any = {
      contents: [{
        parts: [{ text }]
      }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voiceName || 'Kore'
            },
          },
        },
      },
    };

    let response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      if (response.status === 401 && TTS_API_KEYS.length > 1) {
        const altKey = getNextApiKey();
        response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': altKey,
          },
          body: JSON.stringify(requestBody),
        });
      }
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Erro da API Gemini:', response.status);
      console.error('📄 Resposta:', errorText);

      // Tratar erro 429 (rate limit)
      if (response.status === 429) {
        try {
          const errorData = JSON.parse(errorText);
          const retryDelay = errorData.error?.details?.[0]?.retryDelay || '30s';
          return res.status(429).json({
            error: 'Limite de requisições atingido',
            details: `Aguarde ${retryDelay} antes de tentar novamente`,
            retryAfter: retryDelay
          });
        } catch (e) {
          // Se não conseguir parsear, retornar erro genérico
        }
      }

      return res.status(response.status).json({
        error: 'Erro da API Gemini',
        details: errorText
      });
    }

    const data: any = await response.json();
    const audioData = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!audioData) {
      console.error('❌ Nenhum áudio gerado');
      return res.status(500).json({ error: 'Nenhum áudio gerado' });
    }

    // Converter base64 para buffer PCM
    const pcmBuffer = Buffer.from(audioData, 'base64');
    console.log('✅ PCM gerado:', pcmBuffer.length, 'bytes');

    // Converter PCM para WAV
    const wavBuffer = pcmToWav(pcmBuffer, 24000, 1, 16);
    console.log('✅ WAV gerado:', wavBuffer.length, 'bytes');

    // Enviar áudio como resposta (WAV format)
    res.set({
      'Content-Type': 'audio/wav',
      'Content-Length': wavBuffer.length,
    });
    res.send(wavBuffer);
  } catch (error: any) {
    console.error('❌ Erro ao gerar áudio Gemini TTS:', error);
    console.error('Stack:', error.stack);
    res.status(500).json({
      error: 'Erro ao gerar áudio',
      details: error.message
    });
  }
});

export default router;
