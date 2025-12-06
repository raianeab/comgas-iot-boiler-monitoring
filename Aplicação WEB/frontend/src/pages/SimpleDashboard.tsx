/**
 * Dashboard Simplificado
 * 
 * Versão simplificada do dashboard para usuários não-técnicos (síndico e zelador).
 * Foca em informações essenciais com linguagem clara e ações diretas.
 * 
 * Diferenças do dashboard técnico:
 * - Linguagem simples e direta
 * - Menos métricas técnicas
 * - Foco em status e alertas
 * - Ações claras e imediatas
 * - Gráficos simplificados
 */

import { useMemo } from "react";
import { SimpleStatusCard } from "@/components/dashboard/SimpleStatusCard";
import { SimpleMetricCard } from "@/components/dashboard/SimpleMetricCard";
import { SimpleAlertCard } from "@/components/alerts/SimpleAlertCard";
import { MonthlyEstimateCard } from "@/components/dashboard/MonthlyEstimateCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Zap, Flame, AlertCircle, CheckCircle2, MessageSquare } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useDeviceData } from "@/hooks/useDevices";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AdvancedChart } from "@/components/charts/AdvancedChart";

export default function SimpleDashboard() {
  const { user } = useAuth();
  const { data: apiData, isLoading, error } = useDeviceData();

  // Status do dispositivo
  const { data: deviceStatus } = useQuery({
    queryKey: ["deviceStatus"],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");
      const DEVICE_UUID = "550e8400-e29b-41d4-a716-446655440000";

      const response = await fetch(`${API_URL}/api/device-status/${DEVICE_UUID}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Erro ao buscar status");
      return response.json();
    },
    refetchInterval: 5000,
  });

  // Estatísticas diárias
  const { data: dailyStatsData } = useQuery({
    queryKey: ["dailyStats"],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/api/daily-stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Erro ao buscar estatísticas");
      return response.json();
    },
    refetchInterval: 30000,
  });

  // Alertas recentes
  const { data: alertsData } = useQuery({
    queryKey: ["recentAlerts"],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/api/alerts?limit=5`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Erro ao buscar alertas");
      return response.json();
    },
    refetchInterval: 10000,
  });

  // Estimativa mensal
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
    refetchInterval: 300000, // Atualizar a cada 5 minutos
  });


  const recentAlerts = alertsData?.alerts || [];
  const status = deviceStatus?.status || "unknown";
  const lastUpdate = deviceStatus?.last_seen || new Date().toISOString();
  const todayKwh = dailyStatsData?.stats?.totalEnergyKwh || 0;
  const todayM3 = dailyStatsData?.stats?.totalGasM3 || 0;

  const readings = apiData?.data || [];
  const chartData = useMemo(() => {
    if (readings.length === 0) return [];
    const filteredReadings = readings
      .slice(0, 100)
      .filter((reading: any) => reading.time);
    return filteredReadings.map((reading: any) => {
      const date = new Date(reading.time);
      const timeStr = date.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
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


  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Visão Geral</h2>
          <p className="text-muted-foreground">
            Status do sistema de aquecimento
          </p>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro ao carregar dados. Tente novamente mais tarde.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-foreground">Visão Geral</h2>
        <p className="text-muted-foreground">
          Status do sistema de aquecimento do prédio
        </p>
      </div>

      {/* Alertas no topo */}
      {recentAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Alertas ({recentAlerts.length})
              </span>
              <Link to="/alertas">
                <Button variant="outline" size="sm">
                  Ver todos
                </Button>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentAlerts.slice(0, 3).map((alert: any) => (
                <SimpleAlertCard
                  key={alert.id}
                  id={alert.id}
                  severity={alert.severity}
                  message={alert.message}
                  timestamp={alert.timestamp}
                  acknowledged={alert.acknowledged}
                  contactInfo={{
                    name: "Engenheiro",
                    phone: "(11) 99999-9999",
                  }}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Status do Sistema */}
      {isLoading ? (
        <Skeleton className="h-32" />
      ) : (
        <SimpleStatusCard status={status} lastUpdate={lastUpdate} />
      )}

      {/* Métricas Principais */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {isLoading ? (
          <>
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </>
        ) : (
          <>
            <SimpleMetricCard
              title="Energia Hoje"
              value={todayKwh}
              unit="kWh"
              icon={Zap}
              description="Energia térmica gerada hoje"
            />
            <SimpleMetricCard
              title="Gás Hoje"
              value={todayM3}
              unit="m³"
              icon={Flame}
              description="Gás consumido hoje"
            />
          </>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Monitoramento em Tempo Real</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-96" />
          ) : (
            <AdvancedChart
              data={chartData.length > 0 ? chartData : [{ time: "Sem dados" }]}
              previousData={undefined}
              alerts={recentAlerts}
              availableMetrics={[
                { key: "kwh", label: "Energia Térmica", unit: "kWh", color: "#3b82f6", enabled: true, threshold: 50 },
                { key: "m3", label: "Gás Estimado", unit: "m³", color: "#f59e0b", enabled: true, threshold: 0.005 },
                { key: "tempIda", label: "Temperatura de Ida", unit: "°C", color: "#ef4444", enabled: true, threshold: 80 },
                { key: "tempRetorno", label: "Temperatura de Retorno", unit: "°C", color: "#8b5cf6", enabled: true, threshold: 60 },
                { key: "vazao", label: "Vazão", unit: "L/min", color: "#06b6d4", enabled: true, threshold: 15 },
              ]}
              title=""
            />
          )}
        </CardContent>
      </Card>

      


      {/* Mensagem quando não há alertas */}
      {recentAlerts.length === 0 && !isLoading && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <CheckCircle2 className="h-12 w-12 mx-auto text-green-600 mb-4" />
              <p className="text-lg font-medium mb-2">Tudo funcionando normalmente!</p>
              <p className="text-sm text-muted-foreground">
                Não há alertas no momento. O sistema está operando corretamente.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Ações Rápidas */}
      <Card>
        <CardHeader>
          <CardTitle>Ações Rápidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Link to="/alertas">
              <Button variant="outline" className="w-full justify-start">
                <AlertCircle className="h-4 w-4 mr-2" />
                Ver todos os alertas
              </Button>
            </Link>
            <Link to="/chatbot">
              <Button variant="outline" className="w-full justify-start">
                <MessageSquare className="h-4 w-4 mr-2" />
                Perguntar ao assistente
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
