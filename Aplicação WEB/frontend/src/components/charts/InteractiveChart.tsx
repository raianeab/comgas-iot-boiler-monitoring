import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useChartInteraction } from '@/hooks/useChartInteraction';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';

interface ChartDataPoint {
  timestamp: string;
  [key: string]: any;
}

interface InteractiveChartProps {
  data: ChartDataPoint[];
  lines: Array<{
    dataKey: string;
    name: string;
    color: string;
    unit?: string;
  }>;
  height?: number;
  showLegend?: boolean;
}

export function InteractiveChart({
  data,
  lines,
  height = 400,
  showLegend = true,
}: InteractiveChartProps) {
  const { containerRef, visibleRange, zoomLevel, isInteracting, resetView } = useChartInteraction(data.length);
  const isMobile = useIsMobile();

  // Throttle dos dados visíveis durante interação para evitar re-renders excessivos
  const [throttledVisibleRange, setThrottledVisibleRange] = useState(visibleRange);
  const lastRangeRef = useRef(visibleRange);
  
  useEffect(() => {
    if (!isInteracting) {
      setThrottledVisibleRange(visibleRange);
      lastRangeRef.current = visibleRange;
      return;
    }
    
    // Durante interação, só atualizar se mudança for significativa
    const startDiff = Math.abs(visibleRange.start - lastRangeRef.current.start);
    const endDiff = Math.abs(visibleRange.end - lastRangeRef.current.end);
    const threshold = 5; // Só atualizar se mudou mais de 5 índices (reduz re-renders)
    
    if (startDiff > threshold || endDiff > threshold) {
      setThrottledVisibleRange(visibleRange);
      lastRangeRef.current = visibleRange;
    }
  }, [visibleRange, isInteracting]);
  
  useEffect(() => {
    if (!isInteracting) {
      setThrottledVisibleRange(visibleRange);
      lastRangeRef.current = visibleRange;
    }
  }, [isInteracting, visibleRange]);

  // Filtrar dados visíveis baseado no range throttled
  const visibleData = useMemo(() => {
    return data.slice(throttledVisibleRange.start, throttledVisibleRange.end);
  }, [data, throttledVisibleRange.start, throttledVisibleRange.end]);

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  };

  return (
    <div className="relative">
      {/* Barra de ferramentas acima do gráfico */}
      <div className="flex items-center justify-between mb-3 pb-3 border-b">
        {!isMobile && (
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              ⌨️ <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">Shift</kbd>
              <span>+ Scroll = Pan</span>
            </span>
            <span className="flex items-center gap-1">
              ⌨️ <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">Ctrl</kbd>
              <span>+ Scroll = Zoom</span>
            </span>
          </div>
        )}

        <div className="flex items-center gap-3">
          {!isMobile && zoomLevel !== 1 && (
            <div className="px-2 py-1 bg-muted/50 rounded text-xs font-medium">
              Zoom: {zoomLevel.toFixed(1)}x
            </div>
          )}
          {!isMobile && (
            <Button
              variant="outline"
              size="sm"
              onClick={resetView}
              className="h-8"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              Resetar
            </Button>
          )}
        </div>
      </div>

      {/* Gráfico */}
      <div ref={containerRef} className="cursor-grab active:cursor-grabbing">
        <ResponsiveContainer width="100%" height={height}>
          <LineChart
            data={visibleData}
            margin={{ top: 40, right: 30, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
            <XAxis
              dataKey="timestamp"
              stroke="#888"
              tick={{ fontSize: 12 }}
              tickFormatter={formatTimestamp}
            />
            <YAxis stroke="#888" tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                border: 'none',
                borderRadius: '4px',
                color: '#fff',
              }}
              labelFormatter={(label) => {
                const date = new Date(label);
                return date.toLocaleString('pt-BR');
              }}
              formatter={(value: any, name: string) => {
                const line = lines.find((l) => l.dataKey === name);
                const unit = line?.unit || '';
                return [`${Number(value).toFixed(2)}${unit}`, line?.name || name];
              }}
            />
            {showLegend && <Legend />}
            {lines.map((line) => (
              <Line
                key={line.dataKey}
                type="monotone"
                dataKey={line.dataKey}
                name={line.name}
                stroke={line.color}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
                animationDuration={0}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
