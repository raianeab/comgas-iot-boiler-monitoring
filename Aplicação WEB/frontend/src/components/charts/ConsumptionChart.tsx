import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Reading } from "@/data/mockData";

interface ConsumptionChartProps {
  data: Reading[];
  metric: "kwh" | "m3" | "tempIda" | "tempRetorno" | "vazao";
  title: string;
  unit: string;
}

export function ConsumptionChart({ data, metric, title, unit }: ConsumptionChartProps) {
  const formatXAxis = (value: string) => {
    // Se já for uma string formatada (ex: "14:30"), retornar direto
    if (value && value.includes(':') && value.length <= 5) {
      return value;
    }
    // Caso contrário, tentar converter de timestamp
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return value || 'N/A';
    }
    return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  };

  const formatTooltipLabel = (value: string) => {
    // Se já for uma string formatada, retornar direto
    if (value && value.includes(':') && value.length <= 5) {
      return value;
    }
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return value || 'N/A';
    }
    return date.toLocaleString("pt-BR");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart 
            data={data}
            margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="time"
              tickFormatter={formatXAxis}
              className="text-xs"
            />
            <YAxis className="text-xs" />
            <Tooltip
              labelFormatter={formatTooltipLabel}
              formatter={(value: number) => {
                // Mostrar mais casas decimais para valores pequenos (gás)
                const decimals = metric === 'm3' || value < 1 ? 4 : 2;
                return [`${value.toFixed(decimals)} ${unit}`, title];
              }}
              contentStyle={{
                backgroundColor: "hsl(var(--popover))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "var(--radius)",
              }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey={metric}
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              dot={false}
              name={title}
              animationDuration={800}
              animationEasing="ease-in-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
