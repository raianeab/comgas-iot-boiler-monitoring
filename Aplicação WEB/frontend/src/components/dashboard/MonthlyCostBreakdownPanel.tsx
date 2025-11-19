import { useMemo, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DollarSign, Flame, CalendarDays, TrendingUp, Info } from "lucide-react";
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatNumber(value: number, decimals = 2) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: decimals });
}

export function MonthlyCostBreakdownPanel() {
  const [visible, setVisible] = useState(false);
  useEffect(() => { setVisible(true); }, []);

  const { data: monthlyEstimateData } = useQuery({
    queryKey: ["monthlyEstimateForPanel"],
    queryFn: async () => {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/monthly-estimate`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Erro ao buscar estimativa mensal");
      return res.json();
    },
    refetchInterval: 10000,
  });

  const { data: efficiencyYoY } = useQuery({
    queryKey: ["efficiencyYoYForPanel"],
    queryFn: async () => {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/cost-analysis/efficiency?comparisonMode=year_over_year`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Erro ao buscar métricas YoY");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const { data: efficiencyPrev } = useQuery({
    queryKey: ["efficiencyPrevForPanel"],
    queryFn: async () => {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/cost-analysis/efficiency?comparisonMode=previous_period`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Erro ao buscar métricas anteriores");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const { data: breakdownData } = useQuery({
    queryKey: ["costBreakdownPanel"],
    queryFn: async () => {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/cost-analysis/breakdown?period=30`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Erro ao buscar breakdown");
      return res.json();
    },
    staleTime: 300000,
  });

  const projectedCost = monthlyEstimateData?.projection?.monthlyCost ?? 0;
  const avgDailyGas = monthlyEstimateData?.average?.dailyGas ?? 0;
  const gasPrice = monthlyEstimateData?.prices?.gasPricePerM3 ?? 0;
  const daysInMonth = monthlyEstimateData?.totalDaysInMonth ?? 0;
  const volumeProj = avgDailyGas * daysInMonth;
  const dailyCosts = monthlyEstimateData?.dailyCosts ?? [];

  const prevMonthCost = efficiencyPrev?.comparison?.totals?.cost ?? 0;
  const prevMonthGas = efficiencyPrev?.comparison?.totals?.gas ?? 0;
  const prevMonthGasPrice = efficiencyPrev?.comparison?.gasPriceWeighted ?? 0;

  const lastYearCost = efficiencyYoY?.sameMonthLastYear?.cost ?? 0;
  const lastYearGas = efficiencyYoY?.sameMonthLastYear?.gas ?? 0;
  const lastYearGasPrice = efficiencyYoY?.comparison?.gasPriceWeighted ?? 0;

  const prevPercent = prevMonthCost > 0 ? ((projectedCost - prevMonthCost) / prevMonthCost) * 100 : 0;
  const yoyPercent = lastYearCost > 0 ? ((projectedCost - lastYearCost) / lastYearCost) * 100 : 0;

  const prevTariffContribution = prevMonthGas > 0 ? (gasPrice - prevMonthGasPrice) * prevMonthGas : 0;
  const prevConsumptionContribution = prevMonthGasPrice > 0 ? prevMonthGasPrice * (volumeProj - prevMonthGas) : 0;
  const prevTotalDelta = prevTariffContribution + prevConsumptionContribution;

  const yoyTariffContribution = lastYearGas > 0 ? (gasPrice - lastYearGasPrice) * lastYearGas : 0;
  const yoyConsumptionContribution = lastYearGasPrice > 0 ? lastYearGasPrice * (volumeProj - lastYearGas) : 0;
  const yoyTotalDelta = yoyTariffContribution + yoyConsumptionContribution;

  const dailyGasChartData = useMemo(() => {
    return (dailyCosts || []).map((d: any) => ({ label: new Date(d.date).toLocaleDateString("pt-BR"), gas: d.gas ?? 0 }));
  }, [dailyCosts]);

  const topDays = useMemo(() => {
    const list = (dailyCosts || []).slice();
    list.sort((a: any, b: any) => (b.cost || 0) - (a.cost || 0));
    return list.slice(0, 3);
  }, [dailyCosts]);

  const topPeriods = useMemo(() => {
    const list = (breakdownData?.byPeriodOfDay || []).slice();
    list.sort((a: any, b: any) => (b.cost || 0) - (a.cost || 0));
    return list.slice(0, 3);
  }, [breakdownData]);

  const topDaysOfWeek = useMemo(() => {
    const list = (breakdownData?.byDayOfWeek || []).slice();
    list.sort((a: any, b: any) => (b.cost || 0) - (a.cost || 0));
    return list.slice(0, 3);
  }, [breakdownData]);

  return (
    <div className={`transition-opacity duration-150 ease-out ${visible ? 'opacity-100' : 'opacity-0'}`}>
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Custo Projetado do Mês
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="p-4 rounded-lg border">
            <div className="text-sm text-muted-foreground">Projeção Mensal</div>
            <div className="text-2xl font-bold">{formatCurrency(projectedCost)}</div>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-1"><Flame className="h-4 w-4" /> {formatNumber(volumeProj, 3)} m³</span>
                </TooltipTrigger>
                <TooltipContent>Média diária × dias do mês</TooltipContent>
              </Tooltip>
              <span>•</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-1"><DollarSign className="h-4 w-4" /> {formatCurrency(gasPrice)}</span>
                </TooltipTrigger>
                <TooltipContent>Preço do gás por m³</TooltipContent>
              </Tooltip>
              <span>•</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" /> {daysInMonth} dias</span>
                </TooltipTrigger>
                <TooltipContent>Dias no mês atual</TooltipContent>
              </Tooltip>
            </div>
            <div className="text-xs mt-2">
              {`${formatNumber(avgDailyGas, 3)} m³/dia × ${daysInMonth} dias × ${formatCurrency(gasPrice)} = ${formatCurrency(projectedCost)}`}
            </div>
          </div>
          <div className="p-4 rounded-lg border">
            <div className="text-sm text-muted-foreground">Comparativos</div>
            <div className="flex flex-col gap-1 mt-2">
              <div className="flex items-center justify-between">
                <span>Mês passado</span>
                <Badge className={prevPercent >= 0 ? "bg-destructive text-destructive-foreground" : "bg-success text-success-foreground"}>
                  {prevPercent >= 0 ? "+" : ""}{prevPercent.toFixed(1)}%
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Mesmo mês ano anterior</span>
                <Badge className={yoyPercent >= 0 ? "bg-destructive text-destructive-foreground" : "bg-success text-success-foreground"}>
                  {yoyPercent >= 0 ? "+" : ""}{yoyPercent.toFixed(1)}%
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Você gastou {Math.abs(prevPercent).toFixed(1)}% {prevPercent >= 0 ? "a mais" : "a menos"} que no mês passado e {Math.abs(yoyPercent).toFixed(1)}% {yoyPercent >= 0 ? "a mais" : "a menos"} comparado com o mesmo mês do ano passado.
              </div>
            </div>
          </div>
          <div className="p-4 rounded-lg border">
            <div className="text-sm text-muted-foreground">Média de Gás Consumido</div>
            <div className="text-2xl font-bold">{formatNumber(avgDailyGas, 3)} m³/dia</div>
            <div className="mt-2 text-xs text-muted-foreground">Atualiza em tempo real conforme novas leituras</div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="p-4 rounded-lg border space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Info className="h-4 w-4" />
              Composição da projeção
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded bg-muted">
                <div className="text-xs text-muted-foreground">Média diária gás</div>
                <div className="text-lg font-semibold">{formatNumber(avgDailyGas, 3)} m³</div>
              </div>
              <div className="p-3 rounded bg-muted">
                <div className="text-xs text-muted-foreground">Dias</div>
                <div className="text-lg font-semibold">{daysInMonth}</div>
              </div>
              <div className="p-3 rounded bg-muted">
                <div className="text-xs text-muted-foreground">Preço gás</div>
                <div className="text-lg font-semibold">{formatCurrency(gasPrice)}</div>
              </div>
            </div>
          </div>
          <div className="p-4 rounded-lg border space-y-3">
            <div className="text-sm font-medium">Dias mais caros</div>
            <div className="space-y-2">
              {topDays.map((d: any) => (
                <div key={d.date} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{new Date(d.date).toLocaleDateString("pt-BR")}</span>
                  <span className="font-medium">{formatCurrency(d.cost || 0)}</span>
                </div>
              ))}
              {topDays.length === 0 && (
                <div className="text-xs text-muted-foreground">Sem dados suficientes</div>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="p-4 rounded-lg border space-y-3">
            <div className="text-sm font-medium">Padrões por período do dia</div>
            <div className="space-y-2">
              {topPeriods.map((p: any, idx: number) => (
                <div key={`${p.label}-${idx}`} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{p.label}</span>
                  <span className="font-medium">{formatCurrency(p.cost || 0)}</span>
                </div>
              ))}
              {(!topPeriods || topPeriods.length === 0) && (
                <div className="text-xs text-muted-foreground">Sem dados</div>
              )}
            </div>
          </div>
          <div className="p-4 rounded-lg border space-y-3">
            <div className="text-sm font-medium">Padrões por dia da semana</div>
            <div className="space-y-2">
              {topDaysOfWeek.map((p: any, idx: number) => (
                <div key={`${p.label}-${idx}`} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{p.label}</span>
                  <span className="font-medium">{formatCurrency(p.cost || 0)}</span>
                </div>
              ))}
              {(!topDaysOfWeek || topDaysOfWeek.length === 0) && (
                <div className="text-xs text-muted-foreground">Sem dados</div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-lg border">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium">Consumo diário de gás</div>
            <Badge variant="secondary">Últimos dias</Badge>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsBarChart data={dailyGasChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v: number) => formatNumber(v, 3)} width={50} />
                <RechartsTooltip formatter={(v: number) => `${formatNumber(v, 3)} m³`} />
                <Bar dataKey="gas" fill="#f59e0b" />
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
    </div>
  );
}