import { Bot } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface ChartData {
  type: 'chart';
  chartType: 'line' | 'bar' | 'pie' | 'area';
  title: string;
  data: {
    labels: string[];
    datasets: {
      label: string;
      data: number[];
      borderColor?: string;
      backgroundColor?: string | string[];
      fill?: boolean;
    }[];
  };
  message: string;
}

interface ChartMessageProps {
  chartData: ChartData;
  timestamp: Date;
}

// Cores consistentes com o Dashboard
const CHART_COLORS = {
  primary: '#3b82f6',    // blue-500
  secondary: '#8b5cf6',  // violet-500
  accent: '#10b981',     // emerald-500
  warning: '#f59e0b',    // amber-500
  danger: '#ef4444',     // red-500
  info: '#06b6d4',       // cyan-500
};

export function ChartMessage({ chartData, timestamp }: ChartMessageProps) {
  // Converter dados do Chart.js para Recharts
  const convertToRechartsData = () => {
    const { labels, datasets } = chartData.data;
    
    if (chartData.chartType === 'pie') {
      // Para gráfico de pizza
      return labels.map((label, index) => ({
        name: label,
        value: datasets[0].data[index],
        color: Array.isArray(datasets[0].backgroundColor) 
          ? datasets[0].backgroundColor[index] 
          : datasets[0].backgroundColor || CHART_COLORS.primary
      }));
    } else {
      // Para gráficos de linha, barra e área
      return labels.map((label, index) => {
        const dataPoint: any = { name: label };
        datasets.forEach(dataset => {
          dataPoint[dataset.label] = dataset.data[index];
        });
        return dataPoint;
      });
    }
  };

  const data = convertToRechartsData();

  // Tooltip customizado (mesmo estilo do Dashboard)
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || payload.length === 0) return null;

    return (
      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg max-w-xs">
        <p className="font-semibold text-sm mb-2">{label}</p>
        <div className="space-y-1">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-xs">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-muted-foreground">{entry.name}:</span>
              <span className="font-medium">
                {typeof entry.value === 'number' ? entry.value.toFixed(2) : entry.value}
                {getUnit(entry.name)}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Função para obter unidade baseada no nome do dataset
  const getUnit = (name: string) => {
    if (name.includes('Temperatura')) return ' °C';
    if (name.includes('Energia')) return ' kWh';
    if (name.includes('Gás')) return ' m³';
    if (name.includes('Vazão')) return ' L/min';
    return '';
  };

  const renderChart = () => {
    const { datasets } = chartData.data;

    switch (chartData.chartType) {
      case 'line':
        return (
          <div className="h-[240px] sm:h-[320px] md:h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="name" 
                  className="text-xs"
                  interval="preserveStartEnd"
                  minTickGap={50}
                />
                <YAxis className="text-xs" />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                {datasets.map((dataset, index) => (
                  <Line
                    key={index}
                    type="monotone"
                    dataKey={dataset.label}
                    stroke={dataset.borderColor || CHART_COLORS.primary}
                    strokeWidth={2}
                    dot={false}
                    name={dataset.label}
                    animationDuration={500}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        );

      case 'area':
        return (
          <div className="h-[240px] sm:h-[320px] md:h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="name" 
                  className="text-xs"
                  interval="preserveStartEnd"
                  minTickGap={50}
                />
                <YAxis className="text-xs" />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                {datasets.map((dataset, index) => (
                  <Area
                    key={index}
                    type="monotone"
                    dataKey={dataset.label}
                    stroke={dataset.borderColor || CHART_COLORS.info}
                    fill={dataset.backgroundColor || CHART_COLORS.info}
                    fillOpacity={0.3}
                    strokeWidth={2}
                    name={dataset.label}
                    animationDuration={500}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        );

      case 'bar':
        return (
          <div className="h-[240px] sm:h-[320px] md:h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="name" 
                  className="text-xs"
                  interval="preserveStartEnd"
                  minTickGap={50}
                />
                <YAxis className="text-xs" />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                {datasets.map((dataset, index) => (
                  <Bar
                    key={index}
                    dataKey={dataset.label}
                    fill={dataset.backgroundColor || (index === 0 ? CHART_COLORS.accent : CHART_COLORS.warning)}
                    radius={[4, 4, 0, 0]}
                    name={dataset.label}
                    animationDuration={500}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        );

      case 'pie':
        return (
          <div className="h-[240px] sm:h-[320px] md:h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  animationDuration={500}
                >
                  {data.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        );

      default:
        return (
          <div className="text-center py-8 text-muted-foreground">
            Tipo de gráfico não suportado
          </div>
        );
    }
  };

  return (
    <div className="flex gap-3 mb-4 flex-row">
      {/* Avatar */}
      <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600">
        <Bot className="w-5 h-5 text-slate-700 dark:text-slate-200" />
      </div>

      {/* Card do Gráfico - Mesmo estilo do Dashboard */}
      <div className="flex flex-col items-start flex-1">
        <div className="rounded-lg border border-border bg-card w-full max-w-[900px] shadow-sm">
          {/* Header */}
          <div className="p-6 pb-4">
            <h3 className="text-lg font-semibold text-foreground">
              {chartData.title}
            </h3>
          </div>

          {/* Conteúdo do Gráfico */}
          <div className="px-6 pb-6">
            {renderChart()}

            {/* Mensagem explicativa */}
            {chartData.message && (
              <div className="mt-4 flex items-start gap-3 text-xs bg-primary/10 px-4 py-3 rounded-lg border border-primary/20">
                <div className="flex-shrink-0 mt-0.5">
                  <svg
                    className="h-5 w-5 text-primary"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <div className="flex-1">
                  <div className="font-medium text-primary mb-1">Análise:</div>
                  <div className="text-foreground/80">{chartData.message}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        <span className="text-xs text-muted-foreground mt-2">
          {timestamp.toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
    </div>
  );
}
