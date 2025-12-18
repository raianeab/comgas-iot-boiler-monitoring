import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle, Bell, Trash } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert as AlertUI, AlertDescription } from "@/components/ui/alert";
import { useQuery } from "@tanstack/react-query";

export default function Alertas() {
  const [filter, setFilter] = useState<"all" | "critical" | "medium" | "low">(
    "all"
  );

  // Buscar alertas reais da API
  const { data: alertsData, isLoading, error } = useQuery({
    queryKey: ['alerts'],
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
    refetchInterval: 10000, // Atualizar a cada 10 segundos
  });

  const alerts = alertsData?.alerts || [];
  const { data: statusErrorsHistoryData, refetch: refetchStatusHistory } = useQuery({
    queryKey: ["statusErrorsHistory"],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/alerts/status-errors/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) return { errors: [] };
      return response.json();
    },
    refetchInterval: 5000,
  });
  const statusErrors = statusErrorsHistoryData?.errors || [];
  const statusErrorsNormalized = statusErrors.map((e: any) => {
    const sensorName = (id?: string) => (
      id?.endsWith('-sensorTempIda') ? 'Sensor de Temperatura de Ida' :
      id?.endsWith('-sensorTempVolta') ? 'Sensor de Temperatura de Volta' :
      id?.endsWith('-sensorVazao') ? 'Sensor de Vazão' : id
    );
    const name = sensorName(e.sensor_id);
    let desc = '';
    let tip = '';
    switch (e.code) {
      case 'timeout_sensor':
        desc = 'Sem resposta do sensor';
        tip = 'Verifique cabos/conexões e alimentação; confirme o intervalo de leitura.';
        break;
      case 'temp_return_gt_supply':
        desc = 'Retorno mais quente que a ida';
        tip = 'Cheque inversão de sondas, fluxo hidráulico e parâmetros de calibração.';
        break;
      case 'sensor_temp_ida_failed':
        desc = 'Falha no sensor de temperatura de ida';
        tip = 'Inspecione o sensor e cabeamento; substitua se necessário.';
        break;
      case 'sensor_temp_volta_failed':
        desc = 'Falha no sensor de temperatura de volta';
        tip = 'Inspecione o sensor e cabeamento; substitua se necessário.';
        break;
      case 'sensor_vazao_failed':
        desc = 'Falha no sensor de vazão';
        tip = 'Verifique obstruções/pulsos; recalibre e confira o circuito.';
        break;
      default:
        desc = `Erro: ${e.code}`;
        tip = 'Verifique o dispositivo e conexões físicas.';
    }
    return {
      id: `status-${e.id}`,
      severity: e.severity === 'high' ? 'critical' : e.severity === 'medium' ? 'medium' : 'low',
      message: `${name ? name + ': ' : ''}${desc}. ${tip}`,
      timestamp: e.timestamp,
      acknowledged: false,
      _rawId: e.id,
    };
  });
  const alertsCombined = [...statusErrorsNormalized, ...alerts];

  const filteredAlerts = alertsCombined.filter((alert: any) => {
    if (filter === "all") return true;
    if (filter === "critical") return alert.severity === "critical" || alert.severity === "high";
    if (filter === "medium") return alert.severity === "medium";
    if (filter === "low") return alert.severity === "low";
    return true;
  });

  const getAlertBadge = (alert: any) => {
    if (alert.severity === "critical" || alert.severity === "high") {
      return <Badge variant="destructive">Crítico</Badge>;
    }
    if (alert.severity === "low") {
      return <Badge variant="secondary">Info</Badge>;
    }
    return (
      <Badge className="bg-yellow-500 text-white hover:bg-yellow-600">Atenção</Badge>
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

  // Calcular estatísticas
  const stats = {
    total: alertsCombined.length,
    critical: alertsCombined.filter((a: any) => a.severity === 'critical' || a.severity === 'high').length,
    medium: alertsCombined.filter((a: any) => a.severity === 'medium').length,
    low: alertsCombined.filter((a: any) => a.severity === 'low').length,
    new: alertsCombined.filter((a: any) => !a.acknowledged).length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground">Alertas</h2>
        <p className="text-muted-foreground">
          Histórico de alertas e notificações do sistema
        </p>
      </div>

      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm font-medium text-muted-foreground">Total</p>
              <p className="text-3xl font-bold text-foreground">{stats.total}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm font-medium text-muted-foreground">Críticos</p>
              <p className="text-3xl font-bold text-red-600">{stats.critical}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm font-medium text-muted-foreground">Atenção</p>
              <p className="text-3xl font-bold text-yellow-600">{stats.medium}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm font-medium text-muted-foreground">Novos</p>
              <p className="text-3xl font-bold text-primary">{stats.new}</p>
            </div>
          </CardContent>
        </Card>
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
                <SelectItem value="medium">Atenção</SelectItem>
                <SelectItem value="critical">Críticos</SelectItem>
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
                {filteredAlerts.map((alert: any) => (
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
                    <div className="flex items-center gap-2">
                      {!alert.acknowledged && (
                        <Badge variant="outline" className="flex-shrink-0">Novo</Badge>
                      )}
                      <button
                        aria-label="Excluir alerta"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={async () => {
                          const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
                          const token = localStorage.getItem("token");
                          if (alert._rawId) {
                            await fetch(`${API_URL}/api/alerts/status-errors/${alert._rawId}`, {
                              method: 'DELETE',
                              headers: { Authorization: `Bearer ${token}` },
                            });
                            refetchStatusHistory();
                          } else {
                            await fetch(`${API_URL}/api/alerts/${alert.id}/acknowledge`, {
                              method: 'PATCH',
                              headers: { Authorization: `Bearer ${token}` },
                            });
                          }
                        }}
                      >
                        <Trash className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  {alerts.length > 0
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
