/**
 * Card de Resumo Financeiro
 * 
 * Exibe o custo atual do mês com comparação com o mês anterior.
 * Destinado ao dashboard do síndico, focado em impacto financeiro.
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, TrendingDown, Minus, DollarSign, ChevronRight, ChevronLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

interface FinancialSummaryCardProps {
  currentCost: number;
  previousCost?: number;
  comparisonType?: 'year_over_year' | 'month_over_month';
  isLoading?: boolean;
  onShowDetailed?: () => void;
  isDetailedOpen?: boolean;
}

export function FinancialSummaryCard({
  currentCost,
  previousCost,
  comparisonType = 'month_over_month',
  isLoading = false,
  onShowDetailed,
  isDetailedOpen = false,
}: FinancialSummaryCardProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-primary" />
            Resumo Financeiro do Mês
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-32" />
        </CardContent>
      </Card>
    );
  }

  // Calcular comparação
  let comparison = null;
  if (previousCost !== undefined && previousCost > 0) {
    const difference = currentCost - previousCost;
    const percentDifference = (difference / previousCost) * 100;
    comparison = {
      difference,
      percentDifference: Math.abs(percentDifference),
      isPositive: difference < 0, // Economia é positiva
      trend: difference > 0 ? 'up' : difference < 0 ? 'down' : 'stable',
    };
  }

  return (
    <Card className="border-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Resumo Financeiro do Mês
          </CardTitle>
          {onShowDetailed && (
            <Button variant="outline" size="lg" onClick={onShowDetailed} className="gap-2">
              {isDetailedOpen ? (
                <ChevronLeft className="h-5 w-5" />
              ) : (
                <ChevronRight className="h-5 w-5" />
              )}
              Análise detalhada
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Custo Projetado */}
          <div>
            <p className="text-sm text-muted-foreground mb-1">Custo Projetado do Mês</p>
            <p className="text-4xl font-bold text-foreground">
              {currentCost.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
              })}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Baseado na média dos dias já decorridos
            </p>
          </div>

          {/* Comparação com Mês Anterior */}
          {comparison && (
            <div className="flex items-center gap-3 pt-2 border-t border-border">
              {comparison.trend === 'up' && (
                <TrendingUp className="h-5 w-5 text-destructive" />
              )}
              {comparison.trend === 'down' && (
                <TrendingDown className="h-5 w-5 text-success" />
              )}
              {comparison.trend === 'stable' && (
                <Minus className="h-5 w-5 text-muted-foreground" />
              )}
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {comparison.isPositive ? 'Economia' : 'Aumento'} vs {comparisonType === 'year_over_year' ? 'mesmo mês do ano passado' : 'mês anterior'}
                </p>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-lg font-semibold ${
                      comparison.isPositive
                        ? "text-success"
                        : "text-destructive"
                    }`}
                  >
                    {comparison.isPositive ? "-" : "+"}
                    {Math.abs(comparison.difference).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </span>
                  <Badge
                    variant={
                      comparison.isPositive ? "default" : "destructive"
                    }
                    className={comparison.isPositive ? "bg-success hover:bg-success/90" : ""}
                  >
                    {comparison.percentDifference.toFixed(1)}%
                  </Badge>
                </div>
              </div>
            </div>
          )}

          {!comparison && (
            <p className="text-xs text-muted-foreground pt-2 border-t border-border">
              Comparação disponível após o primeiro mês completo
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
