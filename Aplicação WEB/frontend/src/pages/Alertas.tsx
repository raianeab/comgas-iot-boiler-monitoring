import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle, Bell } from "lucide-react";
import { useDeviceData } from "@/hooks/useDevices";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert as AlertUI, AlertDescription } from "@/components/ui/alert";

interface Alert {
  id: string;
  timestamp: string;
  type: "warning" | "error" | "info";
  message: string;
  status: "new" | "seen";
}

export default function Alertas() {
  const [filter, setFilter] = useState<"all" | "warning" | "error" | "info">(
    "all"
  );
  const { data: apiData, isLoading, error } = useDeviceData();
  const readings = apiData?.data || [];

  // Gerar alertas baseados nos dados reais
  const alerts = useMemo(() => {
    const generatedAlerts: Alert[] = [];

    readings.forEach((reading: any, index: number) => {
      const temp_ida = reading.temperature_ida;
      const temp_retorno = reading.temperature_retorno;
      const flow_rate = reading.flow_rate_lpm;
      const deltaT = temp_ida - temp_retorno;

      // Alerta: Temperatura de ida muito alta
      if (temp_ida > 85) {
        generatedAlerts.push({
          id: `temp-high-${index}`,
          timestamp: reading.time,
          type: "warning",
          message: `Temperatura de ida elevada: ${temp_ida.toFixed(
            1
          )}°C (limite: 85°C)`,
          status: index < 3 ? "new" : "seen",
        });
      }

      // Alerta: Delta T muito baixo
      if (deltaT < 8) {
        generatedAlerts.push({
          id: `delta-low-${index}`,
          timestamp: reading.time,
          type: "warning",
          message: `Baixo Delta T detectado: ${deltaT.toFixed(
            1
          )}°C. Verificar circulação.`,
          status: index < 3 ? "new" : "seen",
        });
      }

      // Alerta: Vazão baixa
      if (flow_rate < 10) {
        generatedAlerts.push({
          id: `flow-low-${index}`,
          timestamp: reading.time,
          type: "error",
          message: `Vazão abaixo do normal: ${flow_rate.toFixed(
            1
          )} L/min (mínimo: 10 L/min)`,
          status: index < 3 ? "new" : "seen",
        });
      }

      // Alerta: Consumo alto
      if (reading.calculated_kwh > 3) {
        generatedAlerts.push({
          id: `consumption-high-${index}`,
          timestamp: reading.time,
          type: "info",
          message: `Consumo elevado detectado: ${reading.calculated_kwh.toFixed(
            2
          )} kWh`,
          status: "seen",
        });
      }
    });

    return generatedAlerts.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [readings]);

  const filteredAlerts = alerts.filter((alert) => {
    if (filter === "all") return true;
    return alert.type === filter;
  });

  const getAlertBadge = (alert: Alert) => {
    if (alert.type === "error") {
      return <Badge variant="destructive">Erro</Badge>;
    }
    if (alert.type === "info") {
      return <Badge variant="secondary">Info</Badge>;
    }
    return (
      <Badge className="bg-warning text-warning-foreground">Atenção</Badge>
    );
  };

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Alertas</h2>
          <p className="text-muted-foreground">
            Histórico de alertas e notificações do sistema
          </p>
        </div>
        <AlertUI variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro ao carregar alertas: {error.message}
          </AlertDescription>
        </AlertUI>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground">Alertas</h2>
        <p className="text-muted-foreground">
          Histórico de alertas e notificações do sistema
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Filtros</span>
            <Select
              value={filter}
              onValueChange={(value) => setFilter(value as typeof filter)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os alertas</SelectItem>
                <SelectItem value="info">Informações</SelectItem>
                <SelectItem value="warning">Atenção</SelectItem>
                <SelectItem value="error">Erros</SelectItem>
              </SelectContent>
            </Select>
          </CardTitle>
        </CardHeader>
      </Card>

      {isLoading ? (
        <Card>
          <CardContent className="pt-6">
            <Skeleton className="h-32" />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Alertas ({filteredAlerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredAlerts.length > 0 ? (
              <div className="space-y-3">
                {filteredAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-start gap-4 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-shrink-0 pt-1">
                      {getAlertBadge(alert)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground font-medium">
                        {alert.message}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(alert.timestamp).toLocaleString("pt-BR", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                    {alert.status === "new" && (
                      <Badge variant="outline" className="flex-shrink-0">
                        Novo
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  {readings.length > 0
                    ? "Nenhum alerta para os filtros selecionados."
                    : "Nenhum alerta no momento. Sistema funcionando normalmente."}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
