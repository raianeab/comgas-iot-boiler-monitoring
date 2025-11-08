# 🐛 Correção do Bug de Interrupção na Segunda Fala

## Problema Identificado

Quando o usuário tenta falar pela segunda vez, o sistema:
1. ❌ Interrompe a fala prematuramente
2. ❌ Cancela a entrada de voz
3. ❌ Entra em loop repetindo a mesma resposta

## Causa Raiz

O problema está no gerenciamento de flags e no VAD (Voice Activity Detection):

### 1. Flag `hasTranscriptToSend` não é resetada corretamente
```typescript
// Problema: Flag pode ficar "true" após processamento
hasTranscriptToSend.current = true;
// Depois do processamento, não é resetada antes de reiniciar reconhecimento
```

### 2. VAD continua ativo durante processamento/fala
```typescript
// VAD detecta silêncio e dispara processamento mesmo quando não deveria
onSilenceDetected: () => {
  if (!isProcessingRef.current && !isMutedRef.current && statusRef.current === 'listening') {
    // Pode disparar múltiplas vezes
  }
}
```

### 3. Múltiplos timeouts concorrentes
```typescript
// Timeout do SpeechRecognition (200ms/400ms)
// + Timeout do VAD (500ms)
// = Múltiplos disparos do processAndSpeak()
```

### 4. Reconhecimento reinicia antes do estado estabilizar
```typescript
await new Promise(resolve => setTimeout(resolve, 300)); // Muito curto!
recognition.start(); // Pode captar resíduos de áudio
```

## Solução

### Correção 1: Resetar flags no momento certo
```typescript
recognition.onstart = () => {
  console.log('🎙️ Reconhecimento iniciado');
  setIsListening(true);
  setStatus('listening');
  
  // ✅ RESETAR FLAGS AQUI
  hasTranscriptToSend.current = false;
  lastTranscriptRef.current = '';
  
  // Iniciar VAD
  if (vadRef.current) {
    vadRef.current.start();
  }
};
```

### Correção 2: Parar VAD durante processamento
```typescript
const processAndSpeak = async (text: string) => {
  // Verificar se já está processando
  if (isProcessingRef.current || hasTranscriptToSend.current) {
    console.log('⚠️ Já está processando, ignorando...');
    return;
  }

  // ✅ MARCAR IMEDIATAMENTE
  hasTranscriptToSend.current = true;
  isProcessingRef.current = true;
  
  try {
    // ✅ PARAR RECONHECIMENTO E VAD IMEDIATAMENTE
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    if (vadRef.current) {
      vadRef.current.stop();
    }
    
    // ✅ LIMPAR TIMEOUTS PENDENTES
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = undefined;
    }
    
    // ... resto do processamento
  }
}
```

### Correção 3: Prevenir disparos múltiplos no VAD
```typescript
onSilenceDetected: () => {
  // ✅ VERIFICAR MÚLTIPLAS CONDIÇÕES
  if (isProcessingRef.current || 
      isMutedRef.current || 
      statusRef.current !== 'listening' ||
      hasTranscriptToSend.current) { // ← ADICIONAR ESTA VERIFICAÇÃO
    return;
  }
  
  const transcript = lastTranscriptRef.current.trim();
  if (transcript) {
    // ✅ MARCAR IMEDIATAMENTE ANTES DE PROCESSAR
    hasTranscriptToSend.current = true;
    
    console.log('🔇 [VAD] Silêncio detectado, enviando:', transcript);
    
    // ✅ SEM DELAY - processar imediatamente
    processAndSpeak(transcript);
  }
}
```

### Correção 4: Aumentar delay antes de reiniciar
```typescript
// Após TTS terminar
console.log('🔄 Áudio finalizado, voltando a escutar...');
setTranscript('');
setStatus('listening');
isProcessingRef.current = false;
hasTranscriptToSend.current = false; // ✅ RESETAR AQUI TAMBÉM

// ✅ AUMENTAR DELAY para 500-800ms
await new Promise(resolve => setTimeout(resolve, 800));

// Reiniciar reconhecimento
if (recognitionRef.current) {
  try {
    console.log('🎙️ Reiniciando reconhecimento de voz...');
    recognitionRef.current.start(); // Isso vai chamar onstart que reseta flags
  } catch (e) {
    console.error('Erro ao reiniciar:', e);
  }
}
```

### Correção 5: Limpar transcrição anterior
```typescript
recognition.onresult = (event: any) => {
  // Ignorar se já está processando
  if (isProcessingRef.current || isMuted || hasTranscriptToSend.current) {
    console.log('⚠️ Ignorando transcrição - sistema ocupado');
    return;
  }
  
  // ... processar transcrição
  
  // ✅ LIMPAR TIMEOUT ANTERIOR SEMPRE
  if (silenceTimeoutRef.current) {
    clearTimeout(silenceTimeoutRef.current);
    silenceTimeoutRef.current = undefined;
  }
  
  // ✅ VERIFICAR FLAG ANTES DE CRIAR NOVO TIMEOUT
  if (currentTranscript.trim() && 
      !isProcessingRef.current && 
      !hasTranscriptToSend.current) {
    
    const delay = hasFinalResult ? 200 : 400;
    
    silenceTimeoutRef.current = setTimeout(() => {
      const transcript = lastTranscriptRef.current.trim();
      
      // ✅ VERIFICAR NOVAMENTE ANTES DE PROCESSAR
      if (transcript && 
          !hasTranscriptToSend.current && 
          !isProcessingRef.current) {
        
        hasTranscriptToSend.current = true;
        processAndSpeak(transcript);
      }
    }, delay);
  }
}
```

## Código Corrigido Completo

Vou criar o arquivo com as correções aplicadas...
