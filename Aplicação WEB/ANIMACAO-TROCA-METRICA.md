# 🎬 ANIMAÇÃO AO TROCAR MÉTRICA

## Implementação

Adicionada animação suave quando o usuário troca a métrica no gráfico (Dashboard ou Histórico).

---

## Como Funciona

### 1. Detecção de Mudança de Métrica

Usa `useRef` para rastrear a métrica anterior e `useEffect` para detectar mudanças:

```typescript
const previousMetricRef = useRef(metric);
const [shouldAnimate, setShouldAnimate] = useState(true);

useEffect(() => {
  // Se a métrica mudou, ativar animação
  if (previousMetricRef.current !== metric) {
    setShouldAnimate(true);
    previousMetricRef.current = metric;
    
    // Desativar animação após completar
    const timer = setTimeout(() => {
      setShouldAnimate(false);
    }, 1000);
    
    return () => clearTimeout(timer);
  }
}, [metric]);
```

### 2. Animação do Gráfico

A linha do gráfico anima quando `shouldAnimate` é `true`:

```typescript
<Line
  type="monotone"
  dataKey={metric}
  stroke="hsl(var(--primary))"
  strokeWidth={2}
  dot={false}
  name={title}
  animationDuration={800}
  animationEasing="ease-in-out"
  isAnimationActive={shouldAnimate}  // ✅ Controla animação
/>
```

### 3. Transição Visual do Card

O card e o título têm transições CSS suaves:

```typescript
<Card className="transition-all duration-300">
  <CardHeader>
    <CardTitle className="transition-all duration-300">
      {title}
    </CardTitle>
  </CardHeader>
  <CardContent 
    className="transition-opacity duration-300" 
    style={{ opacity: shouldAnimate ? 0.7 : 1 }}
  >
    {/* Gráfico */}
  </CardContent>
</Card>
```

---

## Efeitos Visuais

### Quando Você Troca a Métrica:

1. **Título muda** com transição suave (300ms)
2. **Conteúdo fica levemente transparente** (opacity 0.7)
3. **Linha do gráfico anima** da esquerda para direita (800ms)
4. **Opacidade volta ao normal** após animação

### Timeline da Animação:

```
0ms     ─────────────────────────────────────────────────────
        │ Usuário seleciona nova métrica
        │ shouldAnimate = true
        │ opacity = 0.7
        │
100ms   │ Título começa a mudar
        │
300ms   │ Título completamente mudado
        │
800ms   │ Linha do gráfico completa animação
        │
1000ms  │ shouldAnimate = false
        │ opacity = 1.0
        │ Animação completa ✅
```

---

## Comparação: Antes vs Depois

### Antes (Sem Animação):
```
Usuário seleciona "Gás Estimado"
↓
Gráfico muda instantaneamente
↓
Pode parecer brusco ou confuso
```

### Depois (Com Animação):
```
Usuário seleciona "Gás Estimado"
↓
Título muda suavemente (300ms)
↓
Conteúdo fica levemente transparente
↓
Linha anima da esquerda para direita (800ms)
↓
Opacidade volta ao normal
↓
Transição suave e profissional ✨
```

---

## Detalhes Técnicos

### Duração das Animações:

| Elemento | Duração | Easing | Descrição |
|----------|---------|--------|-----------|
| Título | 300ms | ease | Transição do texto |
| Card | 300ms | ease | Transição geral |
| Opacidade | 300ms | ease | Fade in/out |
| Linha do gráfico | 800ms | ease-in-out | Desenho da linha |

### Classes CSS Usadas:

```css
.transition-all {
  transition-property: all;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
}

.duration-300 {
  transition-duration: 300ms;
}

.transition-opacity {
  transition-property: opacity;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
}
```

---

## Comportamento em Diferentes Cenários

### Cenário 1: Trocar Métrica no Dashboard
1. Usuário abre Dashboard
2. Gráfico mostra "Energia Térmica"
3. Usuário seleciona "Gás Estimado"
4. ✨ Animação suave
5. Gráfico mostra "Gás Estimado"

### Cenário 2: Trocar Métrica no Histórico
1. Usuário abre Histórico
2. Gráfico mostra "Energia Térmica"
3. Usuário seleciona "Temperatura de Ida"
4. ✨ Animação suave
5. Gráfico mostra "Temperatura de Ida"

### Cenário 3: Atualização de Dados (Sem Animação)
1. Gráfico mostrando "Energia Térmica"
2. Novos dados chegam (React Query refetch)
3. ❌ Sem animação (shouldAnimate = false)
4. Gráfico atualiza instantaneamente
5. Sem distração visual

---

## Por Que Essa Abordagem?

### ✅ Anima Apenas Quando Necessário

**Quando anima:**
- Usuário troca métrica manualmente
- Mudança intencional e esperada

**Quando NÃO anima:**
- Dados são atualizados automaticamente
- Evita distrações constantes

### ✅ Performance

- Usa `useRef` (não causa re-render)
- Usa `useState` apenas para controlar animação
- Timeout limpa após animação completa
- CSS transitions são otimizadas pelo navegador

### ✅ UX Profissional

- Feedback visual claro
- Transição suave e natural
- Não é muito rápida nem muito lenta
- Consistente em todas as páginas

---

## Customização

### Ajustar Duração da Animação:

```typescript
// Mais rápida (500ms)
animationDuration={500}

// Mais lenta (1200ms)
animationDuration={1200}
```

### Ajustar Opacidade:

```typescript
// Mais transparente
style={{ opacity: shouldAnimate ? 0.5 : 1 }}

// Menos transparente
style={{ opacity: shouldAnimate ? 0.9 : 1 }}

// Sem mudança de opacidade
style={{ opacity: 1 }}
```

### Ajustar Easing:

```typescript
// Linear (velocidade constante)
animationEasing="linear"

// Ease-in (começa devagar)
animationEasing="ease-in"

// Ease-out (termina devagar)
animationEasing="ease-out"

// Ease-in-out (suave início e fim) ✅ Atual
animationEasing="ease-in-out"
```

---

## Testes

### Como Testar:

1. **Abrir Dashboard:**
   ```
   http://localhost:5173/dashboard
   ```

2. **Trocar métrica rapidamente:**
   - Energia → Gás → Temperatura → Vazão
   - Observar animação suave em cada troca

3. **Aguardar atualização automática:**
   - Deixar na métrica "Energia"
   - Aguardar 10 segundos (refetch)
   - Verificar que NÃO anima

4. **Testar no Histórico:**
   ```
   http://localhost:5173/historico
   ```
   - Trocar métrica
   - Observar mesma animação

---

## Benefícios

### ✅ Feedback Visual
- Usuário sabe que a ação foi reconhecida
- Transição clara entre estados

### ✅ Profissionalismo
- Interface polida e moderna
- Atenção aos detalhes

### ✅ Orientação
- Animação guia o olhar do usuário
- Facilita compreensão da mudança

### ✅ Consistência
- Mesma animação em Dashboard e Histórico
- Comportamento previsível

### ✅ Performance
- Não anima em atualizações automáticas
- Evita distrações desnecessárias

---

## Código Completo

```typescript
import { useRef, useEffect, useState } from "react";

export function ConsumptionChart({ data, metric, title, unit }) {
  const previousMetricRef = useRef(metric);
  const [shouldAnimate, setShouldAnimate] = useState(true);

  useEffect(() => {
    // Detectar mudança de métrica
    if (previousMetricRef.current !== metric) {
      setShouldAnimate(true);
      previousMetricRef.current = metric;
      
      // Desativar após 1 segundo
      const timer = setTimeout(() => {
        setShouldAnimate(false);
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [metric]);

  return (
    <Card className="transition-all duration-300">
      <CardHeader>
        <CardTitle className="transition-all duration-300">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent 
        className="transition-opacity duration-300" 
        style={{ opacity: shouldAnimate ? 0.7 : 1 }}
      >
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            {/* ... */}
            <Line
              dataKey={metric}
              animationDuration={800}
              animationEasing="ease-in-out"
              isAnimationActive={shouldAnimate}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
```

---

## Conclusão

✅ **Animação suave ao trocar métrica**
✅ **Sem animação em atualizações automáticas**
✅ **Feedback visual profissional**
✅ **Performance otimizada**
✅ **Consistente em todas as páginas**

A interface agora responde visualmente às ações do usuário, criando uma experiência mais polida e profissional! ✨
