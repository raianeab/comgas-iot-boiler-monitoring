/**
 * Card de Status Simplificado
 * 
 * Versão simplificada do StatusCard para usuários não-técnicos.
 * Usa linguagem clara e cores intuitivas para comunicar status rapidamente.
 */

import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, AlertTriangle, XCircle, WifiOff } from "lucide-react";

interface SimpleStatusCardProps {
  status: "online" | "normal" | "warning" | "error" | "offline" | "unknown";
  lastUpdate: string;
}

export function SimpleStatusCard({ status, lastUpdate }: SimpleStatusCardProps) {
  const statusConfig = {
    online: {
      icon: CheckCircle2,
      label: "Tudo funcionando",
      message: "Sistema operando normalmente",
      color: "text-success",
      bgColor: "bg-card border-border",
      iconColor: "text-success",
    },
    normal: {
      icon: CheckCircle2,
      label: "Tudo funcionando",
      message: "Sistema operando normalmente",
      color: "text-success",
      bgColor: "bg-card border-border",
      iconColor: "text-success",
    },
    warning: {
      icon: AlertTriangle,
      label: "Atenção necessária",
      message: "Verifique o sistema",
      color: "text-warning",
      bgColor: "bg-card border-border",
      iconColor: "text-warning",
    },
    error: {
      icon: XCircle,
      label: "Problema detectado",
      message: "Ação imediata necessária",
      color: "text-destructive",
      bgColor: "bg-card border-border",
      iconColor: "text-destructive",
    },
    offline: {
      icon: WifiOff,
      label: "Sistema desconectado",
      message: "Sem comunicação com o equipamento",
      color: "text-muted-foreground",
      bgColor: "bg-card border-border",
      iconColor: "text-muted-foreground",
    },
    unknown: {
      icon: AlertTriangle,
      label: "Aguardando dados",
      message: "Carregando informações...",
      color: "text-muted-foreground",
      bgColor: "bg-card border-border",
      iconColor: "text-muted-foreground",
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;
  const updateTime = new Date(lastUpdate).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Card className={`${config.bgColor} border-2`}>
      <CardContent className="pt-6">
        <div className="flex items-start gap-4">
          <Icon className={`h-8 w-8 ${config.iconColor} flex-shrink-0`} />
          <div className="flex-1">
            <h3 className={`font-semibold text-lg ${config.color} mb-1`}>
              {config.label}
            </h3>
            <p className="text-sm text-muted-foreground mb-2">
              {config.message}
            </p>
            <p className="text-xs text-muted-foreground">
              Atualizado às {updateTime}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}



