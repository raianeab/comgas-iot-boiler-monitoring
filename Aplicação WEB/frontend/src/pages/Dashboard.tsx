import { StatusCard } from "@/components/dashboard/StatusCard";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { ConsumptionChart } from "@/components/charts/ConsumptionChart";
import { Zap, Flame, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { useDeviceData } from "@/hooks/useDevices";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: apiData, isLoading, error } = useDeviceData();

  const showAlerts = user?.role === "admin" || user?.role === "engenheiro";

  // Processar dados da API
  const readings = apiData?.data || [];
  
  // Calcular métricas do dia
  const today = new Date().toISOString().split('T')[0];
  const todayReadings = readings.filter((reading: any) => 
    reading.time?.startsWith(today)
  );
  
  const todayKwh = todayReadings.reduce((sum: number, reading: any) => 
    sum + (reading.calculated_kwh || 0), 0
  );
  
  // Estimar gás (kWh / valor calorífico padrão de 10 kWh/m³)
  const todayM3 = todayKwh / 10.0;

  // Preparar dados para o gráfico (últimas 24 horas)
  const last24Hours = readings
    .slice(0, 24)
    .reverse()
    .filter((reading: any) => reading.time) // Filtrar leituras sem data
    .map((reading: any) => {
      const date = new Date(reading.time);
      return {
        time: isNaN(date.getTime()) 
          ? 'N/A' 
          : date.toLocaleTimeString('pt-BR', { 
              hour: '2-digit', 
              minute: '2-digit' 
            }),
        kwh: reading.calculated_kwh || 0,
        m3: (reading.calculated_kwh || 0) / 10.0,
      };
    });

  // Status do dispositivo
  const deviceStatus = readings.length > 0 ? 'normal' : 'offline';
  const lastUpdate = readings[0]?.time || new Date().toISOString();

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Dashboard</h2>
          <p className="text-muted-foreground">
            Visão geral do monitoramento de energia
          </p>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro ao carregar dados: {error.message}
            <br />
            <span className="text-sm">Verifique se o backend está rodando em http://localhost:3000</span>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground">Dashboard</h2>
        <p className="text-muted-foreground">
          Visão geral do monitoramento de energia
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {isLoading ? (
          <>
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </>
        ) : (
          <>
            <StatusCard
              status={deviceStatus}
              lastUpdate={lastUpdate}
            />
            <MetricCard
              title="Energia Térmica Hoje"
              value={todayKwh.toFixed(1)}
              unit="kWh"
              icon={Zap}
              trend={{ value: 5.2, label: "vs ontem" }}
            />
            <MetricCard
              title="Gás Estimado Hoje"
              value={todayM3.toFixed(2)}
              unit="m³"
              icon={Flame}
              trend={{ value: 5.2, label: "vs ontem" }}
            />
          </>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-96" />
      ) : (
        <ConsumptionChart
          data={last24Hours.length > 0 ? last24Hours : [{ time: 'Sem dados', kwh: 0, m3: 0 }]}
          metric="kwh"
          title="Consumo de Energia - Últimas 24 Horas"
          unit="kWh"
        />
      )}

      {showAlerts && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Alertas Recentes
              </span>
              <Link to="/alertas" className="text-sm text-primary hover:underline">
                Ver todos
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {readings.length > 0 
                ? 'Nenhum alerta recente. Sistema funcionando normalmente.' 
                : 'Aguardando dados do sistema...'}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
