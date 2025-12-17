/**
 * Card de Métrica Simplificado
 * 
 * Versão simplificada do MetricCard com linguagem mais acessível
 * e comparações úteis para usuários não-técnicos.
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface SimpleMetricCardProps {
  title: string;
  value: string | number;
  unit: string;
  icon: LucideIcon;
  description?: string; // Descrição simples do que significa
  comparison?: {
    value: number; // Porcentagem de diferença
    period: string; // "vs mês passado", "vs ontem", etc
  };
  formatValue?: (value: number) => string; // Função para formatar valor
}

export function SimpleMetricCard({
  title,
  value,
  unit,
  icon: Icon,
  description,
  comparison,
  formatValue,
}: SimpleMetricCardProps) {
  // Formatar valor se função fornecida
  const displayValue = formatValue
    ? formatValue(Number(value))
    : typeof value === "number"
    ? value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 })
    : value;

  // Determinar ícone e cor da comparação
  const getComparisonDisplay = () => {
    if (!comparison) return null;

    const isPositive = comparison.value > 0;
    const TrendIcon = isPositive ? TrendingUp : comparison.value < 0 ? TrendingDown : Minus;
    const color = isPositive ? "text-red-600" : "text-green-600";
    const bgColor = isPositive ? "bg-red-50" : "bg-green-50";

    return (
      <div className={`flex items-center gap-1 text-xs ${color} mt-2 px-2 py-1 rounded ${bgColor} w-fit`}>
        <TrendIcon className="h-3 w-3" />
        <span>
          {Math.abs(comparison.value).toFixed(1)}% {comparison.period}
        </span>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Icon className="h-5 w-5 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-foreground">
              {displayValue}
            </span>
            <span className="text-lg font-normal text-muted-foreground">
              {unit}
            </span>
          </div>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
          {getComparisonDisplay()}
        </div>
      </CardContent>
    </Card>
  );
}



