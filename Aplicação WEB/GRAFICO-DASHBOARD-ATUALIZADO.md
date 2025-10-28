# 📊 GRÁFICO DO DASHBOARD ATUALIZADO

## Mudança Implementada

O gráfico do Dashboard agora é **idêntico** ao gráfico do Histórico, permitindo selecionar diferentes métricas.

---

## O Que Mudou

### Antes:
- Gráfico fixo mostrando apenas "Energia Térmica"
- Sem opção de mudar métrica
- Dados limitados às últimas 24 horas

### Depois:
- Gráfico com seletor de métrica (igual ao Histórico)
- 5 métricas disponíveis:
  - ✅ Energia Térmica (kWh)
  - ✅ Gás Estimado (m³)
  - ✅ Temperatura de Ida (°C)
  - ✅ Temperatura de Retorno (°C)
  - ✅ Vazão (L/min)
- Dados das últimas 100 leituras

---

## Funcionalidades Adicionadas

### 1. Seletor de Métrica

Card com dropdown para escolher a métrica:

```typescript
<Card>
  <CardHeader>
    <CardTitle>Gráfico de Monitoramento</CardTitle>
  </CardHeader>
  <CardContent>
    <Select value={metric} onValueChange={(value) => setMetric(value as Metric)}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="kwh">Energia Térmica</SelectItem>
        <SelectItem value="m3">Gás Estimado</SelectItem>
        <SelectItem value="tempIda">Temperatura de Ida</SelectItem>
        <SelectItem value="tempRetorno">Temperatura de Retorno</SelectItem>
        <SelectItem value="vazao">Vazão</SelectItem>
      </SelectContent>
    </Select>
  </CardContent>
</Card>
```

### 2. Dados Processados com useMemo

Mesma lógica do Histórico para processar dados:

```typescript
const chartData = useMemo(() => {
  if (readings.length === 0) return [];

  const filteredReadings = readings
    .slice(0, 100) // Últimas 100 leituras
    .filter((reading: any) => reading.time);

  return filteredReadings.map((reading: any) => {
    const config = metricConfig[metric];
    let value = reading[config.key] || 0;

    const date = new Date(reading.time);
    const timeStr = date.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });

    return {
      time: timeStr,
      [metric]: value
    };
  }).reverse();
}, [readings, metric]);
```

### 3. Gráfico Dinâmico

Título e unidade mudam conforme a métrica selecionada:

```typescript
<ConsumptionChart
  data={chartData.length > 0 ? chartData : [{ time: 'Sem dados', [metric]: 0 }]}
  metric={metric}
  title={metricConfig[metric].label}  // Dinâmico
  unit={metricConfig[metric].unit}    // Dinâmico
/>
```

---

## Configuração de Métricas

```typescript
const metricConfig = {
  kwh: { 
    label: "Energia Térmica", 
    unit: "kWh", 
    key: "calculated_kwh" 
  },
  m3: { 
    label: "Gás Estimado", 
    unit: "m³", 
    key: "gas_m3"  // ✅ Usa coluna do banco
  },
  tempIda: { 
    label: "Temperatura de Ida", 
    unit: "°C", 
    key: "temperature_ida" 
  },
  tempRetorno: { 
    label: "Temperatura de Retorno", 
    unit: "°C", 
    key: "temperature_retorno" 
  },
  vazao: { 
    label: "Vazão", 
    unit: "L/min", 
    key: "flow_rate_lpm" 
  },
};
```

---

## Layout do Dashboard

```
┌─────────────────────────────────────────────────────────┐
│ Dashboard                                               │
│ Visão geral do monitoramento de energia                │
└─────────────────────────────────────────────────────────┘

┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│   Status     │ │ Energia Hoje │ │  Gás Hoje    │
│   Online     │ │   5.1 kWh    │ │   0.59 m³    │
└──────────────┘ └──────────────┘ └──────────────┘

┌─────────────────────────────────────────────────────────┐
│ Gráfico de Monitoramento                                │
│                                                         │
│ Métrica: [Energia Térmica ▼]                           │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ Energia Térmica                                         │
│                                                         │
│     📈 Gráfico de linha                                 │
│                                                         │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ 🚨 Alertas Recentes                    Ver todos →      │
│                                                         │
│ • Temperatura alta: 88°C                                │
│ • Delta T baixo: 6°C                                    │
└─────────────────────────────────────────────────────────┘
```

---

## Comparação: Dashboard vs Histórico

### Semelhanças (Agora):
- ✅ Mesmo seletor de métrica
- ✅ Mesma lógica de processamento de dados
- ✅ Mesmo componente de gráfico (ConsumptionChart)
- ✅ Mesma animação
- ✅ Mesmas 5 métricas disponíveis

### Diferenças:
- **Dashboard**: Últimas 100 leituras (tempo real)
- **Histórico**: Filtro de período (24h, 7d, 30d) + estatísticas

---

## Como Usar

### 1. Acessar Dashboard
```
http://localhost:5173/dashboard
```

### 2. Selecionar Métrica
- Clicar no dropdown "Métrica"
- Escolher entre:
  - Energia Térmica
  - Gás Estimado
  - Temperatura de Ida
  - Temperatura de Retorno
  - Vazão

### 3. Visualizar Gráfico
- Gráfico atualiza automaticamente
- Título e unidade mudam conforme métrica
- Animação suave na transição

---

## Benefícios

### ✅ Consistência
- Mesma experiência em Dashboard e Histórico
- Usuário não precisa aprender interfaces diferentes

### ✅ Flexibilidade
- Visualizar qualquer métrica no Dashboard
- Não precisa ir ao Histórico para ver outras métricas

### ✅ Dados Corretos
- Usa `gas_m3` do banco (calculado com PC e η)
- Não divide por 10 manualmente

### ✅ Tempo Real
- Atualiza a cada 10 segundos
- Mostra últimas 100 leituras

### ✅ Manutenibilidade
- Código compartilhado entre páginas
- Fácil adicionar novas métricas

---

## Exemplo de Uso

### Cenário 1: Monitorar Temperatura
1. Abrir Dashboard
2. Selecionar "Temperatura de Ida"
3. Ver gráfico de temperatura em tempo real
4. Identificar picos ou quedas

### Cenário 2: Verificar Consumo de Gás
1. Abrir Dashboard
2. Selecionar "Gás Estimado"
3. Ver consumo de gás em tempo real
4. Comparar com card "Gás Hoje"

### Cenário 3: Analisar Vazão
1. Abrir Dashboard
2. Selecionar "Vazão"
3. Ver variações de vazão
4. Identificar problemas de circulação

---

## Código Adicionado

### Imports:
```typescript
import { useState, useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
```

### State:
```typescript
const [metric, setMetric] = useState<Metric>("kwh");
```

### Processamento:
```typescript
const chartData = useMemo(() => {
  // ... lógica igual ao Histórico
}, [readings, metric]);
```

### Renderização:
```typescript
<Card>
  <CardHeader>
    <CardTitle>Gráfico de Monitoramento</CardTitle>
  </CardHeader>
  <CardContent>
    <Select value={metric} onValueChange={setMetric}>
      {/* ... opções */}
    </Select>
  </CardContent>
</Card>

<ConsumptionChart
  data={chartData}
  metric={metric}
  title={metricConfig[metric].label}
  unit={metricConfig[metric].unit}
/>
```

---

## Conclusão

✅ **Gráfico do Dashboard agora é idêntico ao do Histórico**
✅ **5 métricas disponíveis para visualização**
✅ **Seletor de métrica com dropdown**
✅ **Dados corretos usando colunas do banco**
✅ **Experiência consistente entre páginas**

O Dashboard agora oferece a mesma flexibilidade do Histórico, permitindo visualizar qualquer métrica em tempo real! 🎯
