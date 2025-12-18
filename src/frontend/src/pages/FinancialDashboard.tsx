/**
 * Dashboard Financeiro para Síndico
 * 
 * Focado em impacto financeiro e tomada de decisão baseada em dados econômicos.
 * Inclui:
 * - Resumo financeiro do mês com comparação
 * - Gráfico de tendência dos últimos 6 meses
 * - Indicadores de eficiência
 * - Alertas de gastos acima do esperado
 * - Link para análise detalhada
 */

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, TrendingUp, Link as LinkIcon } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { FinancialSummaryCard } from "@/components/dashboard/FinancialSummaryCard";
import { TrendChart } from "@/components/dashboard/TrendChart";
import { EfficiencyIndicators } from "@/components/dashboard/EfficiencyIndicators";
import { MonthlyEstimateCard } from "@/components/dashboard/MonthlyEstimateCard";
import { useNavigate } from "react-router-dom";

export default function FinancialDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Buscar estimativa mensal
  const { data: monthlyEstimateData, isLoading: monthlyEstimateLoading } = useQuery({
    queryKey: ["monthlyEstimate"],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/api/monthly-estimate`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Erro ao buscar estimativa mensal");
      return response.json();
    },
    refetchInterval: 10000,
  });

  // Buscar dados históricos
  const { data: historicalData, isLoading: historicalLoading } = useQuery({
    queryKey: ["historicalCosts"],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/api/cost-analysis/historical`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Erro ao buscar dados históricos");
      return response.json();
    },
  });

  // Buscar métricas de eficiência
  const { data: efficiencyData, isLoading: efficiencyLoading } = useQuery({
    queryKey: ["efficiencyMetrics"],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/api/cost-analysis/efficiency`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Erro ao buscar métricas de eficiência");
      return response.json();
    },
    refetchInterval: 300000,
  });

  // Calcular alertas de gastos acima do esperado
  const spendingAlerts = useMemo(() => {
    if (!monthlyEstimateData || !historicalData) return [];

    const alerts = [];
    const currentCost = monthlyEstimateData.accumulated.cost;
    const averageCost = historicalData.averageCost;
    const projectedCost = monthlyEstimateData.projection.monthlyCost;

    // Alerta se gasto atual está acima de 80% do orçamento projetado
    if (projectedCost > 0 && currentCost > projectedCost * 0.8) {
      alerts.push({
        type: "warning",
        message: `Gasto atual está em ${((currentCost / projectedCost) * 100).toFixed(1)}% do orçamento projetado para o mês`,
        severity: currentCost > projectedCost * 0.9 ? "high" : "medium",
      });
    }

    // Alerta se projeção está acima da média
    if (averageCost > 0 && projectedCost > averageCost * 1.1) {
      alerts.push({
        type: "info",
        message: `Projeção do mês está ${(((projectedCost - averageCost) / averageCost) * 100).toFixed(1)}% acima da média dos últimos 6 meses`,
        severity: "medium",
      });
    }

    return alerts;
  }, [monthlyEstimateData, historicalData]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-foreground">Dashboard Financeiro</h2>
        <p className="text-muted-foreground">
          Visão geral dos custos e eficiência do sistema
        </p>
      </div>

      {/* Seção detalhada movida para outra página para evitar poluição visual */}

      {/* Alertas de Gastos */}
      {spendingAlerts.length > 0 && (
        <div className="space-y-2">
          {spendingAlerts.map((alert, index) => (
            <Alert
              key={index}
              variant={alert.severity === "high" ? "destructive" : "default"}
            >
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{alert.message}</AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {/* Resumo Financeiro */}
      <FinancialSummaryCard
        currentCost={monthlyEstimateData?.projection.monthlyCost || 0}
        previousCost={efficiencyData?.sameMonthLastYear?.cost}
        comparisonType={"year_over_year"}
        isLoading={monthlyEstimateLoading || efficiencyLoading}
        onShowDetailed={() => navigate("/dashboard-detalhado")}
        isDetailedOpen={false}
      />

      {/* Indicadores de Eficiência */}
      {efficiencyData && (
        <EfficiencyIndicators
          efficiency={efficiencyData.efficiency}
          potentialSavings={efficiencyData.potentialSavings}
          trend={efficiencyData.trend}
          isLoading={efficiencyLoading}
        />
      )}

      {/* Gráfico de Tendência */}
      {historicalData && (
        <TrendChart
          monthlyData={historicalData.monthlyData}
          isLoading={historicalLoading}
        />
      )}

      {/* Estimativa Mensal */}
      {monthlyEstimateData && (
        <MonthlyEstimateCard
          estimatedMonthlyCost={monthlyEstimateData.projection.monthlyCost}
          accumulatedCost={monthlyEstimateData.accumulated.cost}
          currentDay={monthlyEstimateData.currentDay}
          totalDaysInMonth={monthlyEstimateData.totalDaysInMonth}
          isLoading={monthlyEstimateLoading}
        />
      )}

      {/* Link para Análise Detalhada */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold mb-1">Análise Detalhada</h3>
              <p className="text-sm text-muted-foreground">
                Acesse análises completas de custos, breakdowns e métricas de eficiência
              </p>
            </div>
            <Link to="/analise-custos">
              <Button>
                <LinkIcon className="h-4 w-4 mr-2" />
                Ver Análise Completa
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
