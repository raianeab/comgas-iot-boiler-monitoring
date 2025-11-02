import React from 'react';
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
  const { containerRef, visibleRange, zoomLevel, resetView } = useChartInteraction(data.length);

  // Filtrar dados visíveis baseado no range
  const visibleData = data.slice(visibleRange.start, visibleRange.end);

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  };

  return (
    <div className="relative">
      {/* Controles */}
      <div className="absolute top-2 right-2 z-10 flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={resetView}
          className="bg-background/80 backdrop-blur-sm"
        >
          <RotateCcw className="h-4 w-4 mr-1" />
          Resetar
        </Button>
      </div>

      {/* Instruções */}
      <div className="absolute top-2 left-2 z-10 bg-background/80 backdrop-blur-sm rounded-md px-3 py-2 text-xs text-muted-foreground">
        <div className="flex flex-col gap-1">
          <span>⌨️ <kbd className="px-1 py-0.5 bg-muted rounded">Shift</kbd> + Scroll = Pan horizontal</span>
          <span>⌨️ <kbd className="px-1 py-0.5 bg-muted rounded">Ctrl</kbd> + Scroll = Zoom</span>
        </div>
      </div>

      {/* Indicador de zoom */}
      {zoomLevel !== 1 && (
        <div className="absolute bottom-2 left-2 z-10 bg-background/80 backdrop-blur-sm rounded-md px-3 py-1 text-xs">
          Zoom: {zoomLevel.toFixed(1)}x
        </div>
      )}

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
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
