import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConsumptionChart } from "@/components/charts/ConsumptionChart";
import { useDeviceData } from "@/hooks/useDevices";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

type Period = "24h" | "7d" | "30d";
type Metric = "kwh" | "m3" | "tempIda" | "tempRetorno" | "vazao";

const metricConfig = {
  kwh: { label: "Energia Térmica", unit: "kWh", key: "calculated_kwh" },
  m3: { label: "Gás Estimado", unit: "m³", key: "calculated_kwh" },
  tempIda: { label: "Temperatura de Ida", unit: "°C", key: "temperature_ida" },
  tempRetorno: { label: "Temperatura de Retorno", unit: "°C", key: "temperature_retorno" },
  vazao: { label: "Vazão", unit: "L/min", key: "flow_rate_lpm" },
};

export default function Historico() {
  const [period, setPeriod] = useState<Period>("7d");
  const [metric, setMetric] = useState<Metric>("kwh");
  
  const { data: apiData, isLoading, error } = useDeviceData();
  const readings = apiData?.data || [];

  const data = useMemo(() => {
    if (readings.length === 0) return [];

    const now = new Date();
    let cutoffDate = new Date();
    
    switch (period) {
      case "24h":
        cutoffDate.setHours(now.getHours() - 24);
        break;
      case "7d":
        cutoffDate.setDate(now.getDate() - 7);
        break;
      case "30d":
        cutoffDate.setDate(now.getDate() - 30);
        break;
    }

    const filteredReadings = readings
      .filter((reading: any) => reading.time) // Filtrar leituras sem data
      .filter((reading: any) => {
        const date = new Date(reading.time);
        return !isNaN(date.getTime()) && date >= cutoffDate;
      });

    return filteredReadings.map((reading: any) => {
      const config = metricConfig[metric];
      let value = reading[config.key] || 0;
      
      // Se for m3, converter de kWh
      if (metric === 'm3') {
        value = value / 10.0;
      }

      const date = new Date(reading.time);
      const timeStr = period === "24h" 
        ? date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

      return {
        time: timeStr,
        [metric]: value
      };
    }).reverse();
  }, [readings, period, metric]);

  const config = metricConfig[metric];

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Histórico</h2>
          <p className="text-muted-foreground">
            Análise de dados e tendências de consumo
          </p>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro ao carregar dados: {error.message}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground">Histórico</h2>
        <p className="text-muted-foreground">
          Análise de dados e tendências de consumo
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Período</label>
              <Select value={period} onValueChange={(value) => setPeriod(value as Period)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="24h">Últimas 24 horas</SelectItem>
                  <SelectItem value="7d">Últimos 7 dias</SelectItem>
                  <SelectItem value="30d">Últimos 30 dias</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Métrica</label>
              <Select value={metric} onValueChange={(value) => setMetric(value as Metric)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(metricConfig).map(([key, { label }]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-96" />
      ) : (
        <ConsumptionChart
          data={data.length > 0 ? data : [{ time: 'Sem dados', [metric]: 0 }]}
          metric={metric}
          title={config.label}
          unit={config.unit}
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Estatísticas do Período</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-24" />
          ) : data.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Média</p>
                <p className="text-2xl font-bold">
                  {(
                    data.reduce((sum, reading) => sum + reading[metric], 0) / data.length
                  ).toFixed(metric === 'm3' ? 4 : 2)}{" "}
                  {config.unit}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Máximo</p>
                <p className="text-2xl font-bold">
                  {Math.max(...data.map((r) => r[metric])).toFixed(metric === 'm3' ? 4 : 2)} {config.unit}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Mínimo</p>
                <p className="text-2xl font-bold">
                  {Math.min(...data.map((r) => r[metric])).toFixed(metric === 'm3' ? 4 : 2)} {config.unit}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum dado disponível para o período selecionado.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
