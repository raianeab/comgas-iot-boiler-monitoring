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
import { AdvancedChart } from "@/components/charts/AdvancedChart";
import { useDeviceData } from "@/hooks/useDevices";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

type Period = "24h" | "7d" | "30d";

export default function Historico() {
  const [period, setPeriod] = useState<Period>("7d");
  
  const { data: apiData, isLoading, error } = useDeviceData();
  const readings = apiData?.data || [];

  // Buscar alertas para o período
  const { data: alertsData } = useQuery({
    queryKey: ['historicalAlerts', period],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const token = localStorage.getItem('token');
      
      const response = await fetch(`${API_URL}/api/alerts?limit=100`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) throw new Error('Erro ao buscar alertas');
      return response.json();
    },
    refetchInterval: 30000,
  });

  const alerts = alertsData?.alerts || [];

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
      .filter((reading: any) => reading.time)
      .filter((reading: any) => {
        const date = new Date(reading.time);
        return !isNaN(date.getTime()) && date >= cutoffDate;
      });

    return filteredReadings.map((reading: any) => {
      const date = new Date(reading.time);
      const timeStr = period === "24h" 
        ? date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

      return {
        time: timeStr,
        timestamp: reading.time,
        kwh: reading.calculated_kwh || 0,
        m3: reading.gas_m3 || 0,
        tempIda: reading.temperature_ida || 0,
        tempRetorno: reading.temperature_retorno || 0,
        vazao: reading.flow_rate_lpm || 0,
      };
    }).reverse();
  }, [readings, period]);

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
          <CardTitle>Período de Análise</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <label className="text-sm font-medium">Selecione o período</label>
            <Select value={period} onValueChange={(value) => setPeriod(value as Period)}>
              <SelectTrigger className="w-full md:w-[300px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">Últimas 24 horas</SelectItem>
                <SelectItem value="7d">Últimos 7 dias</SelectItem>
                <SelectItem value="30d">Últimos 30 dias</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-96" />
      ) : (
        <AdvancedChart
          data={data.length > 0 ? data : [{ time: 'Sem dados' }]}
          previousData={undefined} // Pode implementar comparação de períodos
          alerts={alerts}
          availableMetrics={[
            {
              key: "kwh",
              label: "Energia Térmica",
              unit: "kWh",
              color: "#3b82f6",
              enabled: true,
              threshold: 50,
            },
            {
              key: "m3",
              label: "Gás Estimado",
              unit: "m³",
              color: "#f59e0b",
              enabled: true,
              threshold: 0.005,
            },
            {
              key: "tempIda",
              label: "Temperatura de Ida",
              unit: "°C",
              color: "#ef4444",
              enabled: true,
              threshold: 80,
            },
            {
              key: "tempRetorno",
              label: "Temperatura de Retorno",
              unit: "°C",
              color: "#8b5cf6",
              enabled: true,
              threshold: 60,
            },
            {
              key: "vazao",
              label: "Vazão",
              unit: "L/min",
              color: "#06b6d4",
              enabled: true,
              threshold: 15,
            },
          ]}
          title={`Histórico - ${period === '24h' ? 'Últimas 24h' : period === '7d' ? 'Últimos 7 dias' : 'Últimos 30 dias'}`}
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Energia */}
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Energia Média</p>
                <p className="text-xl font-bold">
                  {(data.reduce((sum, r) => sum + r.kwh, 0) / data.length).toFixed(2)} kWh
                </p>
              </div>
              {/* Gás */}
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Gás Médio</p>
                <p className="text-xl font-bold">
                  {(data.reduce((sum, r) => sum + r.m3, 0) / data.length).toFixed(4)} m³
                </p>
              </div>
              {/* Temp Ida */}
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Temp. Ida Média</p>
                <p className="text-xl font-bold">
                  {(data.reduce((sum, r) => sum + r.tempIda, 0) / data.length).toFixed(1)} °C
                </p>
              </div>
              {/* Temp Retorno */}
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Temp. Retorno Média</p>
                <p className="text-xl font-bold">
                  {(data.reduce((sum, r) => sum + r.tempRetorno, 0) / data.length).toFixed(1)} °C
                </p>
              </div>
              {/* Vazão */}
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Vazão Média</p>
                <p className="text-xl font-bold">
                  {(data.reduce((sum, r) => sum + r.vazao, 0) / data.length).toFixed(2)} L/min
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
