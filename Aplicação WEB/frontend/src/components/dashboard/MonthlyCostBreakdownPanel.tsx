import { useMemo, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
 
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import SoftSection from "@/components/ui/SoftSection";
import Skeleton from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { DollarSign, Flame, CalendarDays, TrendingUp, Info, Clock, BarChart2, LineChart } from "lucide-react";
import {
  BarChart as RechartsBarChart,
  LineChart as RechartsLineChart,
  Line,
  Bar,
  Cell,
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

  const { data: breakdownData, isLoading: breakdownLoading } = useQuery({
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

  const [daysRange, setDaysRange] = useState<7 | 14 | 30>(30);
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
  const { data: historicalDailyMonth, isLoading: historicalLoading } = useQuery({
    queryKey: ["historicalDailyMonth"],
    queryFn: async () => {
      const token = localStorage.getItem("token");
      const now = new Date();
      const startStr = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const endStr = new Date().toISOString().split('T')[0];
      const res = await fetch(`${API_URL}/api/cost-analysis/historical?granularity=day&startDate=${startStr}&endDate=${endStr}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Erro ao buscar histórico diário do mês");
      return res.json();
    },
    staleTime: 300000,
  });

  const monthDailyGasData = useMemo(() => {
    const series = (historicalDailyMonth?.datasets?.primary?.series || []) as any[];
    const map = new Map<string, { d: Date; gas: number }>();
    series.forEach((s: any) => {
      (s?.data || []).forEach((pt: any) => {
        const d = pt.periodStart ? new Date(pt.periodStart) : new Date();
        const label = d.toLocaleDateString("pt-BR");
        const gas = (pt.metrics?.gas ?? 0) as number;
        const prev = map.get(label);
        map.set(label, { d, gas: (prev?.gas ?? 0) + gas });
      });
    });
    return Array.from(map.values()).sort((a, b) => a.d.getTime() - b.d.getTime()).map(v => ({ label: v.d.toLocaleDateString("pt-BR"), gas: v.gas }));
  }, [historicalDailyMonth]);

  const visibleDailyGasData = useMemo(() => {
    const n = typeof daysRange === 'number' ? daysRange : 7;
    return monthDailyGasData.slice(Math.max(0, monthDailyGasData.length - n));
  }, [monthDailyGasData, daysRange]);

  const dailyStats = useMemo(() => {
    const values = monthDailyGasData.map(d => d.gas);
    const n = values.length || 1;
    const mean = values.reduce((a, b) => a + b, 0) / n;
    const variance = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / n;
    const std = Math.sqrt(variance);
    return { mean, std };
  }, [monthDailyGasData]);

  const flaggedDailyGasData = useMemo(() => {
    const { mean, std } = dailyStats;
    const upper = mean + 2 * std;
    return visibleDailyGasData.map(d => ({ ...d, outlier: std > 0 && d.gas > upper }));
  }, [visibleDailyGasData, dailyStats]);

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

  const [explanation, setExplanation] = useState<string>("");
  const [explanationLoading, setExplanationLoading] = useState(false);
  const [explanationError, setExplanationError] = useState<string>("");

  const monthKey = new Date().toISOString().slice(0,7);
  const storageKey = `monthly_explanation_${monthKey}`;

  useEffect(() => {
    const cached = localStorage.getItem(storageKey);
    if (cached) setExplanation(cached);
  }, [storageKey]);

  function buildPrompt() {
    return [
      `Explique detalhadamente a projeção mensal de custos de gás.`,
      `Parâmetros: média diária de gás = ${formatNumber(avgDailyGas, 3)} m³/dia; dias no mês = ${daysInMonth}; preço do gás = ${formatCurrency(gasPrice)}; custo projetado = ${formatCurrency(projectedCost)}.`,
      topDays.length ? `Dias mais caros: ${topDays.map((d:any)=>`${new Date(d.date).toLocaleDateString('pt-BR')} (${formatCurrency(d.cost||0)})`).join(', ')}.` : `Sem dias mais caros identificados.`,
      topPeriods.length ? `Períodos de maior custo: ${topPeriods.map((p:any)=>`${p.label} (${formatCurrency(p.cost||0)})`).join(', ')}.` : `Sem padrões por período do dia.`,
      topDaysOfWeek.length ? `Dias da semana com maior custo: ${topDaysOfWeek.map((p:any)=>`${p.label} (${formatCurrency(p.cost||0)})`).join(', ')}.` : `Sem padrões por dia da semana.`,
      `Diretriz de estilo: utilizar linguagem impessoal, profissional e objetiva; evitar saudações e referências diretas ao leitor; não utilizar emojis; apresentar justificativas de forma neutra.`,
      `Formato: responder em Markdown com seções e listas quando adequado (títulos, bullets).`
    ].join(' ');
  }

  async function generateExplanation() {
    const ready = projectedCost > 0 && avgDailyGas > 0 && daysInMonth > 0;
    if (!ready) return;
    const token = localStorage.getItem("token");
    setExplanationLoading(true);
    setExplanationError("");
    try {
      const r = await fetch(`${API_URL}/api/chatbot/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ message: buildPrompt() })
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      const text = data.reply || data.text || data.response || (typeof data === 'string' ? data : JSON.stringify(data));
      setExplanation(text);
      localStorage.setItem(storageKey, text);
    } catch (e: any) {
      setExplanationError(e.message || 'Falha ao gerar explicação');
    } finally {
      setExplanationLoading(false);
    }
  }

  function handleGenerateClick() {
    if (explanationLoading) return;
    if (explanation) {
      setExplanation("");
      localStorage.removeItem(storageKey);
    }
    generateExplanation();
  }

  return (
    <div className={`transition-opacity duration-150 ease-out ${visible ? 'opacity-100' : 'opacity-0'}`}>
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Custo Projetado do Mês
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 sm:space-y-6">
        <SoftSection>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="p-3 sm:p-4 rounded-lg border">
            <div className="text-base md:text-lg text-muted-foreground">Projeção Mensal</div>
            <div className="text-3xl md:text-4xl font-bold leading-tight">{formatCurrency(projectedCost)}</div>
            <div className="mt-2 flex items-center gap-1 md:gap-2 text-xs md:text-sm text-muted-foreground flex-nowrap overflow-x-auto pr-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0"><Flame className="h-4 w-4" /> <span className="font-medium">{formatNumber(volumeProj, 3)} m³</span></span>
                </TooltipTrigger>
                <TooltipContent>Média diária × dias do mês</TooltipContent>
              </Tooltip>
              <span className="flex-none">•</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0"><DollarSign className="h-4 w-4" /> <span className="font-medium">{formatCurrency(gasPrice)}</span></span>
                </TooltipTrigger>
                <TooltipContent>Preço do gás por m³</TooltipContent>
              </Tooltip>
              <span className="flex-none">•</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0"><CalendarDays className="h-4 w-4" /> <span className="font-medium">{daysInMonth} dias</span></span>
                </TooltipTrigger>
                <TooltipContent>Dias no mês atual</TooltipContent>
              </Tooltip>
            </div>
          </div>
          <div className="p-3 sm:p-4 rounded-lg border">
            <div className="text-base md:text-lg text-muted-foreground">Comparativos</div>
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
          <div className="p-3 sm:p-4 rounded-lg border">
            <div className="text-base md:text-lg text-muted-foreground">Média de Gás Consumido</div>
            <div className="text-3xl md:text-4xl font-bold leading-tight">{formatNumber(avgDailyGas, 3)} m³/dia</div>
            <div className="mt-2 text-xs md:text-sm text-muted-foreground">Atualiza em tempo real conforme novas leituras</div>
          </div>
        </div>
        </SoftSection>

        <SoftSection>
        <div className="rounded-lg border space-y-3 -mx-4 md:-mx-6 px-4 md:px-6 py-4 md:py-6">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Info className="h-4 w-4" />
            Fórmula da projeção
          </div>
          <div className="p-3 sm:p-4 rounded bg-muted">
            <div className="text-2xl md:text-3xl font-bold tracking-tight text-center break-words">
              {`${formatNumber(avgDailyGas, 3)} m³/dia × ${daysInMonth} dias × ${formatCurrency(gasPrice)} = ${formatCurrency(projectedCost)}`}
            </div>
          </div>
        </div>
        </SoftSection>

        <SoftSection>
          <Card className="border rounded-lg">
          <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base md:text-lg">Análise Automática</CardTitle>
                <Button size="sm" onClick={handleGenerateClick} disabled={explanationLoading} className={explanationError ? 'border-destructive text-destructive' : ''}>
                  {explanationLoading ? 'Gerando…' : explanation ? 'Regenerar' : 'Gerar análise'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {explanationLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-4" />
                  <Skeleton className="h-4" />
                  <Skeleton className="h-4" />
                </div>
              ) : explanationError ? (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-destructive">{explanationError}</span>
                  <Button size="sm" variant="outline" onClick={()=>{
                    setExplanation("");
                    setExplanationError("");
                    setExplanationLoading(true);
                    const monthKey = new Date().toISOString().slice(0,7);
                    localStorage.removeItem(`monthly_explanation_${monthKey}`);
                    // retrigger by updating deps via state toggle
                    fetch(`${API_URL}/api/chatbot/message`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', ...(localStorage.getItem('token') ? { Authorization: `Bearer ${localStorage.getItem('token')}` } : {}) },
                      body: JSON.stringify({ message: `Explique detalhadamente a projeção mensal de custos com custo ${formatCurrency(projectedCost)} e média diária ${formatNumber(avgDailyGas,3)} m³/dia, dias ${daysInMonth}, preço ${formatCurrency(gasPrice)}. Diretriz de estilo: linguagem impessoal, profissional e objetiva; sem saudações e sem referir-se ao leitor; sem emojis. Formato: Markdown claro com seções e listas quando apropriado.` })
                    }).then(async r=>{
                      if (!r.ok) throw new Error(`HTTP ${r.status}`);
                      const d = await r.json();
                      const t = d.reply || d.text || d.response || (typeof d === 'string' ? d : JSON.stringify(d));
                      setExplanation(t);
                    }).catch(e=> setExplanationError(e.message || 'Falha ao gerar explicação')).finally(()=> setExplanationLoading(false));
                  }}>Tentar novamente</Button>
                </div>
              ) : (
                <div className="prose prose-sm sm:prose-base max-w-none text-foreground dark:prose-invert">
                  {explanation ? (
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        h1: ({ children }) => <h2 className="text-lg md:text-xl font-bold mt-4 mb-2">{children}</h2>,
                        h2: ({ children }) => <h3 className="text-base md:text-lg font-semibold mt-4 mb-2">{children}</h3>,
                        h3: ({ children }) => <h4 className="text-base font-semibold mt-3 mb-2">{children}</h4>,
                        p: ({ children }) => <p className="mb-3 leading-relaxed">{children}</p>,
                        strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                        em: ({ children }) => <em className="italic text-muted-foreground">{children}</em>,
                        ul: ({ children }) => <ul className="list-disc pl-5 space-y-1">{children}</ul>,
                        ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1">{children}</ol>,
                        li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                        blockquote: ({ children }) => (
                          <blockquote className="border-l-2 pl-3 italic text-muted-foreground">{children}</blockquote>
                        ),
                        code: ({ inline, children }) => (
                          inline ? (
                            <code className="bg-muted rounded px-1 py-0.5">{children}</code>
                          ) : (
                            <pre className="bg-muted rounded p-3 overflow-x-auto">
                              <code>{children}</code>
                            </pre>
                          )
                        ),
                        table: ({ children }) => <table className="table-auto w-full my-3">{children}</table>,
                        th: ({ children }) => <th className="text-left font-semibold border-b p-2">{children}</th>,
                        td: ({ children }) => <td className="border-b p-2 align-top">{children}</td>,
                      }}
                    >
                      {explanation}
                    </ReactMarkdown>
                  ) : (
                    'Aguardando geração da análise automática.'
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </SoftSection>

        <SoftSection>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="p-3 sm:p-4 md:p-5 rounded-lg border shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <CalendarDays className="h-4 w-4" />
              Dias mais caros
            </div>
            <div className="mt-3 rounded-md border bg-muted/30 divide-y divide-border">
              {breakdownLoading ? (
                <div className="p-3 space-y-2">
                  <Skeleton className="h-4" />
                  <Skeleton className="h-4" />
                  <Skeleton className="h-4" />
                </div>
              ) : topDays.map((d: any) => (
                <div key={d.date} className="flex items-center justify-between px-3 py-2 hover:bg-muted/50 transition-colors">
                  <span className="text-muted-foreground">{new Date(d.date).toLocaleDateString("pt-BR")}</span>
                  <span className="font-semibold">{formatCurrency(d.cost || 0)}</span>
                </div>
              ))}
              {topDays.length === 0 && (
                <div className="px-3 py-2 text-xs text-muted-foreground">Sem dados suficientes</div>
              )}
            </div>
          </div>
          <div className="p-3 sm:p-4 md:p-5 rounded-lg border shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Clock className="h-4 w-4" />
              Padrões por período do dia
            </div>
            <div className="mt-3 rounded-md border bg-muted/30 divide-y divide-border">
              {breakdownLoading ? (
                <div className="p-3 space-y-2">
                  <Skeleton className="h-4" />
                  <Skeleton className="h-4" />
                  <Skeleton className="h-4" />
                </div>
              ) : topPeriods.map((p: any, idx: number) => (
                <div key={`${p.label}-${idx}`} className="flex items-center justify-between px-3 py-2 hover:bg-muted/50 transition-colors">
                  <span className="text-muted-foreground">{p.label}</span>
                  <span className="font-semibold">{formatCurrency(p.cost || 0)}</span>
                </div>
              ))}
              {(!topPeriods || topPeriods.length === 0) && (
                <div className="px-3 py-2 text-xs text-muted-foreground">Sem dados</div>
              )}
            </div>
          </div>
          <div className="p-3 sm:p-4 md:p-5 rounded-lg border shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <CalendarDays className="h-4 w-4" />
              Padrões por dia da semana
            </div>
            <div className="mt-3 rounded-md border bg-muted/30 divide-y divide-border">
              {breakdownLoading ? (
                <div className="p-3 space-y-2">
                  <Skeleton className="h-4" />
                  <Skeleton className="h-4" />
                  <Skeleton className="h-4" />
                </div>
              ) : topDaysOfWeek.map((p: any, idx: number) => (
                <div key={`${p.label}-${idx}`} className="flex items-center justify-between px-3 py-2 hover:bg-muted/50 transition-colors">
                  <span className="text-muted-foreground">{p.label}</span>
                  <span className="font-semibold">{formatCurrency(p.cost || 0)}</span>
                </div>
              ))}
              {(!topDaysOfWeek || topDaysOfWeek.length === 0) && (
                <div className="px-3 py-2 text-xs text-muted-foreground">Sem dados</div>
              )}
            </div>
          </div>
        </div>
        </SoftSection>

        <SoftSection>
        <div className="p-3 sm:p-4 rounded-lg border">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="text-sm font-medium">Consumo diário de gás</div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 rounded-md border bg-muted/30 p-1">
                <span className="text-xs font-medium text-muted-foreground">Período</span>
                <ToggleGroup type="single" value={String(daysRange)} onValueChange={(v) => v && setDaysRange(Number(v) as 7 | 14 | 30)} className="flex">
                  <ToggleGroupItem value="7" className="px-3 py-1">7 dias</ToggleGroupItem>
                  <ToggleGroupItem value="14" className="px-3 py-1">14 dias</ToggleGroupItem>
                  <ToggleGroupItem value="30" className="px-3 py-1">30 dias</ToggleGroupItem>
                </ToggleGroup>
              </div>
              <div className="flex items-center gap-2 rounded-md border bg-muted/30 p-1">
                <span className="text-xs font-medium text-muted-foreground">Visualização</span>
                <ToggleGroup type="single" value={chartType} onValueChange={(v) => v && setChartType(v as 'bar' | 'line')} className="flex">
                  <ToggleGroupItem value="bar" className="px-3 py-1 flex items-center gap-2"><BarChart2 className="h-4 w-4" /> Barras</ToggleGroupItem>
                  <ToggleGroupItem value="line" className="px-3 py-1 flex items-center gap-2"><LineChart className="h-4 w-4" /> Linha</ToggleGroupItem>
                </ToggleGroup>
              </div>
            </div>
          </div>
          <div className="h-72 sm:h-96 md:h-[28rem]">
            <ResponsiveContainer width="100%" height="100%">
              {historicalLoading ? (
                <div className="p-4 space-y-3">
                  <Skeleton className="h-6" />
                  <Skeleton className="h-6" />
                  <Skeleton className="h-6" />
                </div>
              ) : chartType === 'bar' ? (
                <RechartsBarChart data={flaggedDailyGasData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(v: number) => formatNumber(v, 3)} width={50} />
                  <RechartsTooltip formatter={(v: number) => `${formatNumber(v, 3)} m³`} />
                  <Bar dataKey="gas" name="Gás" isAnimationActive animationDuration={300} animationEasing="ease-in-out">
                    {flaggedDailyGasData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.outlier ? "#ef4444" : "#22c55e"} />
                    ))}
                  </Bar>
                </RechartsBarChart>
              ) : (
                <RechartsLineChart data={flaggedDailyGasData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(v: number) => formatNumber(v, 3)} width={50} />
                  <RechartsTooltip formatter={(v: number) => `${formatNumber(v, 3)} m³`} />
                  <Line
                    type="monotone"
                    dataKey="gas"
                    name="Gás"
                    stroke="#22c55e"
                    strokeWidth={2}
                    isAnimationActive
                    animationDuration={300}
                    animationEasing="ease-in-out"
                    dot={(props: any) => {
                      const isOutlier = props?.payload?.outlier;
                      return (
                        <circle cx={props.cx} cy={props.cy} r={3} fill={isOutlier ? "#ef4444" : "#22c55e"} />
                      );
                    }}
                  />
                </RechartsLineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
        </SoftSection>
      </CardContent>
    </Card>
    </div>
  );
}
