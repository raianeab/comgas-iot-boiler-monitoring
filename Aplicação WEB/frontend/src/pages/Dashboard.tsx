import { useState, useMemo } from "react";
import { StatusCard } from "@/components/dashboard/StatusCard";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { ConsumptionChart } from "@/components/charts/ConsumptionChart";
import { AdvancedChart } from "@/components/charts/AdvancedChart";
import { Zap, Flame, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { useDeviceData } from "@/hooks/useDevices";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useQuery } from "@tanstack/react-query";
export default function Dashboard() {
  const { user } = useAuth();
  
  const { data: apiData, isLoading, error } = useDeviceData();
  const { data: deviceStatus } = useQuery({
    queryKey: ['deviceStatus'],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const token = localStorage.getItem('token');
      const DEVICE_UUID = '550e8400-e29b-41d4-a716-446655440000';
      
      const response = await fetch(`${API_URL}/api/device-status/${DEVICE_UUID}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) throw new Error('Erro ao buscar status');
      return response.json();
    },
    refetchInterval: 5000, // Atualizar a cada 5 segundos
  });

  const showAlerts = user?.role === "admin" || user?.role === "engenheiro";

  // Buscar estatísticas do dia
  const { data: dailyStatsData } = useQuery({
    queryKey: ['dailyStats'],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const token = localStorage.getItem('token');
      
      const response = await fetch(`${API_URL}/api/daily-stats`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) throw new Error('Erro ao buscar estatísticas');
      return response.json();
    },
    refetchInterval: 30000, // Atualizar a cada 30 segundos
  });

  // Buscar alertas recentes
  const { data: alertsData } = useQuery({
    queryKey: ['recentAlerts'],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const token = localStorage.getItem('token');
      
      const response = await fetch(`${API_URL}/api/alerts?limit=5`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) throw new Error('Erro ao buscar alertas');
      return response.json();
    },
    enabled: showAlerts,
    refetchInterval: 10000, // Atualizar a cada 10 segundos
  });

  const recentAlerts = alertsData?.alerts || [];

  // Processar dados da API
  const readings = apiData?.data || [];
  
  // Usar estatísticas do dia do endpoint específico
  const todayKwh = dailyStatsData?.stats?.totalEnergyKwh || 0;
  const todayM3 = dailyStatsData?.stats?.totalGasM3 || 0;

  // Preparar dados para o gráfico (últimas 100 leituras)
  const chartData = useMemo(() => {
    if (readings.length === 0) return [];

    const filteredReadings = readings
      .slice(0, 100) // Últimas 100 leituras
      .filter((reading: any) => reading.time);

    return filteredReadings.map((reading: any) => {
      const date = new Date(reading.time);
      const timeStr = date.toLocaleTimeString('pt-BR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });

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
  }, [readings]);

  // Status do dispositivo (do endpoint de status)
  const status = deviceStatus?.status || 'unknown';
  const lastUpdate = deviceStatus?.last_seen || readings[0]?.time || new Date().toISOString();
  const statusMessage = deviceStatus?.message;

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
              status={status}
              lastUpdate={lastUpdate}
              message={statusMessage}
            />
            <MetricCard
              title="Energia Térmica Hoje"
              value={todayKwh.toFixed(1)}
              unit="kWh"
              icon={Zap}
            />
            <MetricCard
              title="Gás Estimado Hoje"
              value={todayM3.toFixed(2)}
              unit="m³"
              icon={Flame}
            />
          </>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-96" />
      ) : (
        <AdvancedChart
          data={chartData.length > 0 ? chartData : [{ time: 'Sem dados' }]}
          previousData={undefined} // Pode ser implementado depois
          alerts={recentAlerts}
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
          title="Monitoramento em Tempo Real"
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
            {recentAlerts.length === 0 ? (
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  Nenhum alerta no momento. Sistema funcionando normalmente.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentAlerts.map((alert: any) => (
                  <div
                    key={alert.id}
                    className="flex items-start gap-4 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-shrink-0 pt-1">
                      <Badge 
                        variant={
                          alert.severity === 'critical' || alert.severity === 'high' 
                            ? 'destructive' 
                            : 'secondary'
                        }
                        className={
                          alert.severity === 'medium' 
                            ? 'bg-yellow-500 text-white hover:bg-yellow-600' 
                            : ''
                        }
                      >
                        {alert.severity === 'critical' ? 'Crítico' :
                         alert.severity === 'high' ? 'Crítico' :
                         alert.severity === 'medium' ? 'Atenção' : 'Info'}
                      </Badge>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground font-medium">
                        {alert.message}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(alert.timestamp).toLocaleString('pt-BR', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>
                    {!alert.acknowledged && (
                      <Badge variant="outline" className="flex-shrink-0">
                        Novo
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
