import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ConsumptionChart } from "@/components/charts/ConsumptionChart";
import { AdvancedChart } from "@/components/charts/AdvancedChart";
import { useDeviceData } from "@/hooks/useDevices";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Calendar as CalendarIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { format as formatDate } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

type Period = "24h" | "7d" | "30d" | "custom";

export default function Historico() {
  const [period, setPeriod] = useState<Period>("7d");
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>();
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>();
  
  // Calcular datas de início e fim baseado no período
  const { startDate, endDate } = useMemo(() => {
    if (period === "custom" && customStartDate && customEndDate) {
      return {
        startDate: customStartDate.toISOString(),
        endDate: customEndDate.toISOString(),
      };
    }

    const now = new Date();
    const end = now.toISOString();
    const start = new Date();
    
    switch (period) {
      case "24h":
        start.setHours(now.getHours() - 24);
        break;
      case "7d":
        start.setDate(now.getDate() - 7);
        break;
      case "30d":
        start.setDate(now.getDate() - 30);
        break;
      default:
        start.setDate(now.getDate() - 7);
    }

    return {
      startDate: start.toISOString(),
      endDate: end,
    };
  }, [period, customStartDate, customEndDate]);

  // Buscar dados com filtro de data
  const { data: apiData, isLoading, error } = useDeviceData(undefined, startDate, endDate, 10000);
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

    return readings
      .filter((reading: any) => reading.time)
      .map((reading: any) => {
        const date = new Date(reading.time);
        const timeStr = period === "24h" 
          ? date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
          : date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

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
          <div className="space-y-4">
            {/* Atalhos */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant={period === "24h" ? "default" : "outline"}
                size="sm"
                onClick={() => setPeriod("24h")}
              >
                24 horas
              </Button>
              <Button
                variant={period === "7d" ? "default" : "outline"}
                size="sm"
                onClick={() => setPeriod("7d")}
              >
                7 dias
              </Button>
              <Button
                variant={period === "30d" ? "default" : "outline"}
                size="sm"
                onClick={() => setPeriod("30d")}
              >
                30 dias
              </Button>
              <Button
                variant={period === "custom" ? "default" : "outline"}
                size="sm"
                onClick={() => setPeriod("custom")}
              >
                Personalizado
              </Button>
            </div>

            {/* Intervalo Personalizado */}
            {period === "custom" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg">
                <div className="space-y-2">
                  <Label>Data Início</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !customStartDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {customStartDate ? formatDate(customStartDate, "PPP", { locale: ptBR }) : "Selecione"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={customStartDate}
                        onSelect={setCustomStartDate}
                        locale={ptBR}
                        disabled={(date) => date > new Date()}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>Data Fim</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !customEndDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {customEndDate ? formatDate(customEndDate, "PPP", { locale: ptBR }) : "Selecione"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={customEndDate}
                        onSelect={setCustomEndDate}
                        locale={ptBR}
                        disabled={(date) => date > new Date() || (customStartDate && date < customStartDate)}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {customStartDate && customEndDate && (
                  <div className="col-span-full text-sm text-muted-foreground">
                    {Math.ceil((customEndDate.getTime() - customStartDate.getTime()) / (1000 * 60 * 60 * 24))} dias selecionados
                  </div>
                )}
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              💡 Use a barra inferior do gráfico para navegar e fazer zoom
            </p>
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
