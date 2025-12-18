/**
 * Card de Alerta Simplificado
 * 
 * Versão simplificada de alertas com linguagem clara e ações sugeridas.
 * Focado em comunicar o problema e o que fazer, não em detalhes técnicos.
 */

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Phone,
  MessageSquare,
  Info,
} from "lucide-react";

interface SimpleAlertCardProps {
  id: string;
  severity: "critical" | "high" | "medium" | "low";
  message: string; // Mensagem técnica original
  simpleMessage?: string; // Mensagem simplificada (se não fornecida, será gerada)
  timestamp: string;
  acknowledged?: boolean;
  suggestedAction?: string; // O que fazer
  contactInfo?: {
    name: string;
    phone: string;
  };
  onAcknowledge?: (id: string) => void;
  onContact?: (id: string) => void;
}

/**
 * Traduz mensagens técnicas para linguagem simples
 */
function translateToSimpleMessage(technicalMessage: string): string {
  const translations: Record<string, string> = {
    "temperatura": "Água muito quente",
    "temperature": "Água muito quente",
    "temp_ida": "Água saindo muito quente",
    "temp_retorno": "Água voltando muito quente",
    "flow_rate": "Pouca água circulando",
    "vazão": "Pouca água circulando",
    "offline": "Sistema desconectado",
    "online": "Sistema conectado",
    "threshold": "limite",
    "above": "acima de",
    "below": "abaixo de",
  };

  let simple = technicalMessage.toLowerCase();
  Object.entries(translations).forEach(([tech, simpleWord]) => {
    simple = simple.replace(new RegExp(tech, "gi"), simpleWord);
  });

  // Capitalizar primeira letra
  return simple.charAt(0).toUpperCase() + simple.slice(1);
}

/**
 * Gera ação sugerida baseada no tipo de alerta
 */
function generateSuggestedAction(
  message: string,
  severity: string
): string {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("temperatura") || lowerMessage.includes("temperature")) {
    if (lowerMessage.includes("alta") || lowerMessage.includes("high") || lowerMessage.includes("above")) {
      return "Verificar se a caldeira está regulada corretamente";
    }
    return "Verificar se a caldeira está ligada e funcionando";
  }

  if (lowerMessage.includes("vazão") || lowerMessage.includes("flow")) {
    return "Verificar se há vazamento ou obstrução nas tubulações";
  }

  if (lowerMessage.includes("offline") || lowerMessage.includes("desconectado")) {
    return "Verificar conexão do equipamento e ligar técnico se necessário";
  }

  if (severity === "critical" || severity === "high") {
    return "Contatar técnico imediatamente";
  }

  return "Monitorar situação e contatar técnico se persistir";
}

export function SimpleAlertCard({
  id,
  severity,
  message,
  simpleMessage,
  timestamp,
  acknowledged = false,
  suggestedAction,
  contactInfo,
  onAcknowledge,
  onContact,
}: SimpleAlertCardProps) {
  const displayMessage = simpleMessage || translateToSimpleMessage(message);
  const action = suggestedAction || generateSuggestedAction(message, severity);

  const severityConfig = {
    critical: {
      label: "URGENTE",
      color: "bg-destructive text-destructive-foreground",
      borderColor: "border-destructive",
      bgColor: "bg-muted",
      icon: AlertCircle,
      iconColor: "text-destructive",
    },
    high: {
      label: "URGENTE",
      color: "bg-destructive text-destructive-foreground",
      borderColor: "border-destructive",
      bgColor: "bg-muted",
      icon: AlertCircle,
      iconColor: "text-destructive",
    },
    medium: {
      label: "ATENÇÃO",
      color: "bg-warning text-warning-foreground",
      borderColor: "border-warning",
      bgColor: "bg-muted",
      icon: AlertTriangle,
      iconColor: "text-warning",
    },
    low: {
      label: "INFORMAÇÃO",
      color: "bg-primary text-primary-foreground",
      borderColor: "border-primary",
      bgColor: "bg-muted",
      icon: Info,
      iconColor: "text-primary",
    },
  };

  const config = severityConfig[severity];
  const Icon = config.icon;
  const alertDate = new Date(timestamp).toLocaleString("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <Card className={`${config.bgColor} border-2 ${config.borderColor}`}>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 flex-1">
              <Icon className={`h-6 w-6 ${config.iconColor} flex-shrink-0 mt-0.5`} />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Badge className={config.color}>{config.label}</Badge>
                  {acknowledged && (
                    <Badge variant="outline" className="bg-success text-success-foreground border-success">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Resolvido
                    </Badge>
                  )}
                </div>
                <h3 className="font-semibold text-lg mb-1">{displayMessage}</h3>
                <p className="text-sm text-muted-foreground">{alertDate}</p>
              </div>
            </div>
          </div>

          {/* Ação Sugerida */}
          <div className="bg-card rounded-lg p-4 border border-border">
            <p className="text-sm font-medium mb-2">O que fazer:</p>
            <p className="text-sm text-muted-foreground">{action}</p>
          </div>

          {/* Ações */}
          <div className="flex flex-wrap gap-2">
            {!acknowledged && onAcknowledge && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onAcknowledge(id)}
                className="flex-1 min-w-[140px]"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Marcar como resolvido
              </Button>
            )}
            {contactInfo && onContact && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onContact(id)}
                className="flex-1 min-w-[140px]"
              >
                <Phone className="h-4 w-4 mr-2" />
                Ligar {contactInfo.name}
              </Button>
            )}
          </div>

          {/* Informações de Contato */}
          {contactInfo && (
            <div className="text-xs text-muted-foreground pt-2 border-t border-border">
              <p>
                📞 Contato técnico: {contactInfo.name} - {contactInfo.phone}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
