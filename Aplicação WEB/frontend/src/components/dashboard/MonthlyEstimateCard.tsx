/**
 * Card de Estimativa Mensal
 * 
 * Exibe estimativa de custo mensal baseada nos custos dos dias anteriores do mês.
 * Calcula média diária e projeta o custo total do mês.
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Calendar, DollarSign } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface MonthlyEstimateCardProps {
  estimatedMonthlyCost: number;
  accumulatedCost: number;
  currentDay: number;
  totalDaysInMonth: number;
  isLoading?: boolean;
}

export function MonthlyEstimateCard({
  estimatedMonthlyCost,
  accumulatedCost,
  currentDay,
  totalDaysInMonth,
  isLoading = false,
}: MonthlyEstimateCardProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            Estimativa Mensal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20" />
        </CardContent>
      </Card>
    );
  }

  const progress = (currentDay / totalDaysInMonth) * 100;
  const remainingDays = totalDaysInMonth - currentDay;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          Estimativa Mensal
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Custo Estimado Total */}
          <div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-3xl font-bold text-foreground">
                {estimatedMonthlyCost.toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Projeção para o mês completo
            </p>
          </div>

          {/* Progresso do Mês */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Progresso do mês</span>
              <span className="font-medium">
                Dia {currentDay} de {totalDaysInMonth}
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Informações Adicionais */}
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Gasto até agora</p>
              <p className="text-sm font-semibold">
                {accumulatedCost.toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Dias restantes</p>
              <p className="text-sm font-semibold">{remainingDays} dias</p>
            </div>
          </div>

          {/* Indicador Visual */}
          <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2">
            <TrendingUp className="h-3 w-3" />
            <span>
              Baseado na média dos {currentDay} dias já decorridos
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}


