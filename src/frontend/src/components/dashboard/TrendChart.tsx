/**
 * Gráfico de Tendência de Custos
 * 
 * Exibe gráfico de linha com custos dos últimos 6 meses.
 * Permite visualizar tendências e padrões de consumo.
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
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

interface TrendChartProps {
  monthlyData: Array<{
    month: number;
    year: number;
    monthName: string;
    cost: number;
  }>;
  isLoading?: boolean;
}

export function TrendChart({ monthlyData, isLoading = false }: TrendChartProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tendência de Custos (6 meses)</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64" />
        </CardContent>
      </Card>
    );
  }

  // Preparar dados para o gráfico
  const chartData = monthlyData.map((month) => ({
    name: new Date(month.year, month.month - 1).toLocaleDateString("pt-BR", {
      month: "short",
      year: "numeric",
    }),
    "Custo (R$)": Number(month.cost.toFixed(2)),
    fullMonth: month.monthName,
  }));

  // Calcular tendência geral
  let trend: "up" | "down" | "stable" = "stable";
  if (chartData.length >= 2) {
    const first = chartData[0]["Custo (R$)"];
    const last = chartData[chartData.length - 1]["Custo (R$)"];
    const change = ((last - first) / first) * 100;
    if (change > 5) trend = "up";
    else if (change < -5) trend = "down";
  }

  // Calcular média
  const average =
    chartData.length > 0
      ? chartData.reduce((sum, d) => sum + d["Custo (R$)"], 0) /
        chartData.length
      : 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Tendência de Custos (6 meses)</CardTitle>
          {trend !== "stable" && (
            <div className="flex items-center gap-2">
              {trend === "up" ? (
                <TrendingUp className="h-4 w-4 text-red-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-green-600" />
              )}
              <span className="text-sm text-muted-foreground">
                Média: {average.toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground">
            <p>Não há dados suficientes para exibir o gráfico</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="name"
                className="text-xs"
                tick={{ fill: "currentColor" }}
              />
              <YAxis
                className="text-xs"
                tick={{ fill: "currentColor" }}
                tickFormatter={(value) =>
                  `R$ ${value.toLocaleString("pt-BR", {
                    maximumFractionDigits: 0,
                  })}`
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
                formatter={(value: number) => [
                  value.toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  }),
                  "Custo",
                ]}
                labelFormatter={(label, payload) => {
                  if (payload && payload[0]) {
                    return payload[0].payload.fullMonth;
                  }
                  return label;
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="Custo (R$)"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ fill: "hsl(var(--primary))", r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}



