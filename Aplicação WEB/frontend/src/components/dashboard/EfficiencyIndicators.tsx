/**
 * Indicadores de Eficiência
 * 
 * Exibe cards com métricas de eficiência energética, economia potencial,
 * custo/m² e tendência. Focado em dados financeiros para o síndico.
 */

import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Minus, Zap, DollarSign, Target, BarChart3 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

interface EfficiencyIndicatorsProps {
  efficiency: {
    current: number;
    previous: number;
    change: number;
    unit: string;
  };
  potentialSavings: {
    amount: number;
    projectedCost: number;
    currentCost: number;
  };
  trend: "up" | "down" | "stable";
  isLoading?: boolean;
}

export function EfficiencyIndicators({
  efficiency,
  potentialSavings,
  trend,
  isLoading = false,
}: EfficiencyIndicatorsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    );
  }

  const savingsColor = potentialSavings.amount > 0 ? "text-success" : "text-destructive";
  const efficiencyColor = efficiency.change >= 0 ? "text-success" : "text-destructive";
  const efficiencyBadgeVariant = efficiency.change >= 0 ? "default" : "destructive";
  const indicators = [
    {
      title: "Eficiência Energética",
      value: efficiency.current.toFixed(2),
      unit: efficiency.unit,
      change: efficiency.change,
      icon: Zap,
      color: efficiencyColor,
      bgColor: "bg-card",
      borderColor: "border-border",
      description: "Energia gerada por m³ de gás",
    },
    {
      title: "Eficiência comparativa",
      value: efficiency.previous ? efficiency.previous.toFixed(2) : 0,
      unit: efficiency.unit,
      change: efficiency.change,
      icon: TrendingDown,
      color: efficiency.change >= 0 ? "text-success" : "text-destructive",
      bgColor: "bg-card",
      borderColor: "border-border",
      description: "Diferença de " + (efficiency.change > 0 ? "+" : "") + efficiency.change.toFixed(1) + "%",
    },
    {
      title: "Economia Potencial",
      value: potentialSavings.amount,
      unit: "R$",
      isCurrency: true,
      icon: Target,
      color: savingsColor,
      bgColor: "bg-card",
      borderColor: "border-border",
      description: "Economia se mantiver o ritmo atual vs média histórica",
    },
    {
      title: "Tendência de Custo",
      value: trend === "up" ? "Crescendo" : trend === "down" ? "Decrescendo" : "Estável",
      icon: BarChart3,
      color: trend === "up" ? "text-destructive" : trend === "down" ? "text-success" : "text-muted-foreground",
      bgColor: "bg-card",
      borderColor: "border-border",
      description: "Custo diário médio vs mesmo período do ano anterior",
      trendIcon: trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {indicators.map((indicator, index) => {
        const Icon = indicator.icon;
        const TrendIcon = indicator.trendIcon;

        return (
          <Card
            key={index}
            className={`${indicator.bgColor} ${indicator.borderColor} border-2`}
          >
            <CardContent className="pt-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 ${indicator.color}`} />
                  <h3 className="text-xs font-medium text-foreground">
                    {indicator.title}
                  </h3>
                </div>
                {TrendIcon && (
                  <TrendIcon className={`h-3 w-3 ${indicator.color}`} />
                )}
              </div>
              <div className="mt-3">
                <p className={`text-xl font-bold ${indicator.color} mb-1`}>
                  {indicator.isCurrency
                    ? indicator.value.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })
                    : indicator.value}
                  {!indicator.isCurrency && indicator.unit && (
                    <span className="text-xs font-normal text-muted-foreground ml-1">
                      {indicator.unit}
                    </span>
                  )}
                </p>
                {indicator.change !== undefined && (
                  <Badge
                    variant={indicator === indicators[0] ? efficiencyBadgeVariant : indicator.change > 0 ? "default" : "secondary"}
                    className={indicator === indicators[0]
                      ? efficiency.change >= 0 ? "bg-success hover:bg-success/90" : ""
                      : indicator.change > 0 ? "bg-success hover:bg-success/90" : ""}
                  >
                    {indicator.change > 0 ? "+" : ""}
                    {indicator.change.toFixed(1)}%
                  </Badge>
                )}
                <p className="text-[11px] text-muted-foreground mt-2">
                  {indicator.description}
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}



