/**
 * Script para testar TTS com múltiplas requisições paralelas (simula frontend)
 * Agora com suporte para até 8 chaves de API e merge de áudios
 */

const fetch = require('node-fetch');
const fs = require('fs');

const API_URL = 'http://localhost:3000';

// Função para concatenar arquivos WAV
function mergeWavFiles(wavBuffers) {
  if (wavBuffers.length === 0) return null;
  if (wavBuffers.length === 1) return wavBuffers[0];

  // Ler header do primeiro arquivo
  const firstBuffer = wavBuffers[0];
  const header = firstBuffer.slice(0, 44);
  
  // Extrair dados de áudio de todos os buffers (pular header de 44 bytes)
  const audioDataChunks = wavBuffers.map(buffer => buffer.slice(44));
  
  // Calcular tamanho total dos dados de áudio
  const totalAudioSize = audioDataChunks.reduce((sum, chunk) => sum + chunk.length, 0);
  
  // Criar novo header com tamanho atualizado
  const newHeader = Buffer.from(header);
  const fileSize = 36 + totalAudioSize;
  newHeader.writeUInt32LE(fileSize, 4); // Atualizar tamanho do arquivo
  newHeader.writeUInt32LE(totalAudioSize, 40); // Atualizar tamanho dos dados
  
  // Concatenar tudo
  return Buffer.concat([newHeader, ...audioDataChunks]);
}

// Texto de teste MAIOR para aproveitar as 8 chaves
const TEST_TEXT = `
Maquiavel dizia que “os homens esquecem mais facilmente a morte do pai do que a perda do patrimônio”. É uma frase cruel, mas profundamente reveladora. Ela expõe o que muitos tentam esconder: o ser humano é movido menos por virtude e mais por interesse. A bondade, muitas vezes, é apenas a forma mais elegante de disfarçar o egoísmo.

O pensamento maquiavélico incomoda porque arranca o verniz da moral. Ele nos força a olhar para o que somos quando ninguém está olhando — quando o poder, o medo ou o desejo falam mais alto que a consciência. “O fim justifica os meios” é uma frase que ele nunca escreveu exatamente assim, mas que resume bem a essência do que queria dizer: não basta parecer bom, é preciso ser eficaz. A moral sem resultado é um luxo que poucos podem pagar.

Mas pense: e se a virtude, em si, for apenas uma estratégia social? E se a honestidade for valorizada apenas porque facilita o convívio, não porque é justa? Talvez a verdade mais desconfortável de Maquiavel seja esta — a moral é útil enquanto serve ao poder; quando atrapalha, ela é descartada.

Ele via a política como uma arena, não como um templo. Quem entra nela com boas intenções e sem astúcia é devorado pelos que conhecem as regras do jogo. O poder, dizia ele, não se mantém com pureza, mas com prudência. E essa prudência, muitas vezes, exige que se pareça virtuoso enquanto se age com frieza.

“O homem que quiser ser bom em todas as coisas inevitavelmente se arruinará entre tantos que não são bons.” Essa frase é um golpe direto na ingenuidade humana. Ela nos obriga a admitir que a bondade, sozinha, não protege ninguém — e que, às vezes, ser justo exige uma dose de crueldade calculada.

No fundo, o que Maquiavel propõe é um espelho — e poucos têm coragem de encará-lo. Porque ao olharmos, percebemos que o jogo do poder não está apenas nos palácios, mas dentro de nós. Está nas pequenas manipulações, nas palavras escolhidas para persuadir, nos silêncios usados para controlar.

A pergunta que ele deixa ecoar, ainda hoje, é simples e devastadora: até que ponto você é bom por escolha — e até que ponto é bom apenas porque não tem poder suficiente para ser mau?
`;

// Dividir texto em chunks inteligentes por sentenças completas
// Usa número adaptável de APIs conforme necessário
function splitText(text, maxChunks = 8) {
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
  const chunks = [];
  const sentencesPerChunk = Math.ceil(validSentences.length / maxChunks);
  
  for (let i = 0; i < validSentences.length; i += sentencesPerChunk) {
    const chunkSentences = validSentences.slice(i, i + sentencesPerChunk);
    chunks.push(chunkSentences.join(' ').trim());
  }
  
  return chunks;
}

async function generateChunkAudio(text, index) {
  const startTime = Date.now();
  
  try {
    const response = await fetch(`${API_URL}/api/gemini-tts/generate-speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const audioBuffer = await response.buffer();
    const duration = Date.now() - startTime;

    return {
      index,
      duration,
      size: audioBuffer.length,
      audioBuffer,
      success: true,
    };
  } catch (error) {
    return {
      index,
      duration: Date.now() - startTime,
      error: error.message,
      success: false,
    };
  }
}

async function testParallelTTS() {
  console.log('🧪 TESTE DE TTS PARALELO (Simulando Frontend)\n');
  console.log('📝 Texto completo:', TEST_TEXT.substring(0, 100) + '...');
  console.log('📏 Tamanho total:', TEST_TEXT.length, 'caracteres\n');

  // Dividir em chunks
  const chunks = splitText(TEST_TEXT);
  console.log(`📦 Dividido em ${chunks.length} chunks:`);
  chunks.forEach((chunk, i) => {
    console.log(`   ${i + 1}. "${chunk.substring(0, 50)}..." (${chunk.length} chars)`);
  });
  console.log('');

  const overallStart = Date.now();
  
  console.log('🚀 Iniciando requisições PARALELAS...\n');

  // Fazer todas as requisições em paralelo
  const promises = chunks.map((chunk, index) => generateChunkAudio(chunk, index));
  const results = await Promise.all(promises);

  const overallEnd = Date.now();
  const totalDuration = overallEnd - overallStart;

  console.log('\n📊 RESULTADOS:\n');
  
  results.forEach(result => {
    if (result.success) {
      console.log(`✅ Chunk ${result.index + 1}: ${result.duration}ms (${(result.size / 1024).toFixed(2)} KB)`);
    } else {
      console.log(`❌ Chunk ${result.index + 1}: ERRO - ${result.error}`);
    }
  });

  const successCount = results.filter(r => r.success).length;
  const totalSize = results.reduce((sum, r) => sum + (r.size || 0), 0);
  const avgDuration = results.reduce((sum, r) => sum + r.duration, 0) / results.length;

  console.log('\n📈 ESTATÍSTICAS:');
  console.log(`⏱️  Tempo total (paralelo): ${totalDuration}ms`);
  console.log(`⏱️  Tempo médio por chunk: ${avgDuration.toFixed(0)}ms`);
  console.log(`✅ Chunks bem-sucedidos: ${successCount}/${chunks.length}`);
  console.log(`📊 Tamanho total: ${(totalSize / 1024).toFixed(2)} KB`);
  console.log(`⚡ Velocidade: ${(TEST_TEXT.length / (totalDuration / 1000)).toFixed(0)} caracteres/segundo`);
  console.log(`🎯 Ganho: ${chunks.length} requisições em ${totalDuration}ms (vs ~${(avgDuration * chunks.length).toFixed(0)}ms sequencial)`);

  // Salvar áudios dos chunks individuais
  console.log('\n💾 Salvando áudios individuais...');
  const timestamp = Date.now();
  results.forEach(result => {
    if (result.success && result.audioBuffer) {
      const filename = `test-parallel-chunk-${result.index + 1}-${timestamp}.wav`;
      fs.writeFileSync(filename, result.audioBuffer);
      console.log(`   ✅ Chunk ${result.index + 1} salvo: ${filename}`);
    }
  });

  // Juntar todos os chunks em um único áudio
  console.log('\n🔗 Juntando chunks em áudio único...');
  const audioBuffers = results
    .filter(r => r.success && r.audioBuffer)
    .sort((a, b) => a.index - b.index)
    .map(r => r.audioBuffer);
  
  if (audioBuffers.length > 0) {
    const mergedAudio = mergeWavFiles(audioBuffers);
    const mergedFilename = `test-parallel-merged-${timestamp}.wav`;
    fs.writeFileSync(mergedFilename, mergedAudio);
    console.log(`✅ Áudio completo salvo: ${mergedFilename}`);
    console.log(`📊 Tamanho final: ${(mergedAudio.length / 1024).toFixed(2)} KB`);
  }
}

// Executar teste
console.log('🚀 Iniciando teste paralelo...\n');
testParallelTTS();
