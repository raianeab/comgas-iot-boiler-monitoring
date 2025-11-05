/**
 * Script para testar performance do TTS com múltiplas chaves
 */

const fetch = require('node-fetch');
const fs = require('fs');

const API_URL = 'http://localhost:3000';

// Texto de teste (médio/longo para testar chunks)
const TEST_TEXT = `
O sistema de monitoramento industrial ThermoFlow oferece análise em tempo real de temperatura, 
pressão, vazão e consumo energético. Com dashboards interativos e alertas inteligentes, 
você pode acompanhar o desempenho de suas máquinas e identificar problemas antes que se tornem críticos.
A plataforma utiliza inteligência artificial para prever falhas e otimizar processos, 
garantindo máxima eficiência operacional e redução de custos. Nosso chatbot integrado 
responde perguntas sobre seus dados em linguagem natural, facilitando a tomada de decisões estratégicas.
`;

async function testTTS() {
  console.log('🧪 TESTE DE PERFORMANCE TTS\n');
  console.log('📝 Texto de teste:', TEST_TEXT.substring(0, 100) + '...');
  console.log('📏 Tamanho:', TEST_TEXT.length, 'caracteres\n');

  const startTime = Date.now();
  
  try {
    console.log('⏱️  Iniciando requisição...');
    
    const response = await fetch(`${API_URL}/api/gemini-tts/generate-speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: TEST_TEXT }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Erro:', response.status);
      console.error('📄 Resposta:', errorText);
      return;
    }

    const audioBuffer = await response.buffer();
    const endTime = Date.now();
    const duration = endTime - startTime;

    console.log('\n✅ SUCESSO!');
    console.log('⏱️  Tempo total:', duration, 'ms');
    console.log('📊 Tamanho do áudio:', audioBuffer.length, 'bytes');
    console.log('📊 Taxa:', (audioBuffer.length / 1024).toFixed(2), 'KB');
    console.log('⚡ Velocidade:', (TEST_TEXT.length / (duration / 1000)).toFixed(0), 'caracteres/segundo');

    // Salvar áudio para teste
    const filename = `test-audio-${Date.now()}.wav`;
    fs.writeFileSync(filename, audioBuffer);
    console.log('💾 Áudio salvo em:', filename);

  } catch (error) {
    console.error('❌ Erro ao testar TTS:', error.message);
  }
}

// Executar teste
console.log('🚀 Iniciando teste...\n');
testTTS();
