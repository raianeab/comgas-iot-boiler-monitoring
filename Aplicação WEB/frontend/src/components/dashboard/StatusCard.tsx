import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity } from "lucide-react";

interface StatusCardProps {
  status: "online" | "normal" | "warning" | "error" | "offline" | "unknown";
  lastUpdate: string;
  message?: string;
  error_detail?: { code?: string; sensor_id?: string } | null;
}

export function StatusCard({ status, lastUpdate, message, error_detail }: StatusCardProps) {
  const statusConfig = {
    online: {
      label: "Online",
      variant: "default" as const,
      className: "bg-success text-success-foreground",
      description: "Sistema operando normalmente",
    },
    normal: {
      label: "Normal",
      variant: "default" as const,
      className: "bg-success text-success-foreground",
      description: "Sistema operando normalmente",
    },
    warning: {
      label: "Atenção",
      variant: "secondary" as const,
      className: "bg-warning text-warning-foreground",
      description: "Comunicação lenta",
    },
    error: {
      label: "Erro",
      variant: "destructive" as const,
      className: "bg-destructive text-destructive-foreground",
      description: "Ação imediata necessária",
    },
    offline: {
      label: "Offline",
      variant: "destructive" as const,
      className: "bg-destructive text-destructive-foreground",
      description: "Dispositivo sem comunicação",
    },
    unknown: {
      label: "Erro",
      variant: "destructive" as const,
      className: "bg-destructive text-destructive-foreground",
      description: "Dispositivo sem dados",
    },
  };

  const config = statusConfig[status];
  const updateTime = new Date(lastUpdate).toLocaleTimeString("pt-BR");

  const sensorName = (id?: string) => (
    id?.endsWith('-sensorTempIda') ? 'Sensor de Temperatura de Ida' :
    id?.endsWith('-sensorTempVolta') ? 'Sensor de Temperatura de Volta' :
    id?.endsWith('-sensorVazao') ? 'Sensor de Vazão' : id
  );

  const friendlyError = (() => {
    if (status !== 'error' || !error_detail) return null;
    const name = sensorName(error_detail.sensor_id) || '';
    const baseName = name.replace(/^Sensor\s+de\s+/i, '').replace(/^Sensor\s+/i, '');
    return baseName ? `Falha no sensor ${baseName}` : 'Falha no sensor';
  })();

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Activity className="h-4 w-4" />
          Status do Sistema
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-3">
          <Badge className={config.className} variant={config.variant}>
            {config.label}
          </Badge>
          <div>
            <p className="text-sm text-muted-foreground">
              {friendlyError || message || config.description}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Última atualização: {updateTime}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
