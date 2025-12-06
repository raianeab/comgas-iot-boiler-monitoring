import * as React from "react";
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
  Hr,
} from "@react-email/components";

interface AlarmEmailProps {
  alarmName: string;
  deviceName: string;
  metric: string;
  condition: string;
  threshold: string;
  currentValue: number;
  severity: "critical" | "high" | "medium" | "low";
  timestamp: string;
  dashboardUrl?: string;
}

// Cores da Comgas
const COMGAS_BLUE = "#003d82";
const COMGAS_GREEN = "#00a859";
const COMGAS_DARK_BLUE = "#001f42";

// Configuração por severidade
const severityConfig = {
  critical: { label: "CRÍTICO", color: "#dc2626" },
  high: { label: "ALTO", color: "#ea580c" },
  medium: { label: "MÉDIO", color: "#eab308" },
  low: { label: "BAIXO", color: "#3b82f6" },
};

// Traduzir métricas técnicas para linguagem natural
const translateMetric = (metric: string): string => {
  const translations: Record<string, string> = {
    temp_ida: "Temperatura de Ida",
    temp_retorno: "Temperatura de Retorno",
    vazao: "Vazão",
    energia: "Energia Consumida",
    gas: "Gás Consumido",
    delta_t: "Diferença de Temperatura (ΔT)",
  };
  return translations[metric] || metric;
};

// Traduzir condições para linguagem natural
const translateCondition = (condition: string, metric: string, threshold: string, currentValue: number): string => {
  const metricName = translateMetric(metric);
  const unit = getUnit(metric);
  
  const translations: Record<string, string> = {
    "greater_than": `${metricName} ultrapassou o limite de ${threshold}${unit}`,
    "less_than": `${metricName} está abaixo do mínimo de ${threshold}${unit}`,
    "equals": `${metricName} atingiu exatamente ${threshold}${unit}`,
    "not_equals": `${metricName} está diferente de ${threshold}${unit}`,
    "greater_than_or_equal": `${metricName} atingiu ou ultrapassou ${threshold}${unit}`,
    "less_than_or_equal": `${metricName} está em ${threshold}${unit} ou abaixo`,
  };
  
  return translations[condition] || `${metricName} ${condition} ${threshold}${unit}`;
};

// Obter unidade da métrica
const getUnit = (metric: string): string => {
  const units: Record<string, string> = {
    temp_ida: "°C",
    temp_retorno: "°C",
    delta_t: "°C",
    vazao: " L/min",
    energia: " kWh",
    gas: " m³",
  };
  return units[metric] || "";
};

export const AlarmEmail = ({
  alarmName,
  deviceName,
  metric,
  condition,
  threshold,
  currentValue,
  severity,
  timestamp,
  dashboardUrl = "http://localhost:5173/dashboard",
}: AlarmEmailProps) => {
  const config = severityConfig[severity];
  const translatedMetric = translateMetric(metric);
  const translatedCondition = translateCondition(condition, metric, threshold, currentValue);
  const unit = getUnit(metric);

  return (
    <Html>
      <Head />
      <Preview>
        Alarme {config.label}: {alarmName}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header */}
          <Section style={header}>
            <Heading style={title}>ThermoFlow</Heading>
            <Text style={subtitle}>Sistema de Monitoramento</Text>
          </Section>

          {/* Alerta */}
          <Section style={alertSection}>
            <Text style={{ ...severityBadge, backgroundColor: config.color }}>
              ⚠️ {config.label}
            </Text>
            <Heading style={alertTitle}>Alarme Disparado</Heading>
            <Text style={alarmNameStyle}>{alarmName}</Text>
            <Text style={alertDescription}>
              {translatedCondition}
            </Text>
          </Section>

          {/* Valor Atual */}
          <Section style={valueSection}>
            <Text style={valueLabel}>Valor Atual</Text>
            <Text style={{ ...valueNumber, color: config.color }}>
              {currentValue.toFixed(2)}{unit}
            </Text>
          </Section>

          {/* Informações */}
          <Section style={infoSection}>
            <table style={infoTable}>
              <thead>
                <tr>
                  <td style={infoLabel}>Informação</td>
                  <td style={infoValue}>Valor</td>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={infoLabel}>Dispositivo:</td>
                  <td style={infoValue}>{deviceName}</td>
                </tr>
                <tr>
                  <td style={infoLabel}>Métrica:</td>
                  <td style={infoValue}>{translatedMetric}</td>
                </tr>
                <tr>
                  <td style={infoLabel}>Condição:</td>
                  <td style={infoValue}>{translatedCondition}</td>
                </tr>
                <tr>
                  <td style={infoLabel}>Limite Configurado:</td>
                  <td style={infoValue}>{threshold}{unit}</td>
                </tr>
                <tr>
                  <td style={infoLabel}>Data/Hora:</td>
                  <td style={infoValue}>{new Date(timestamp).toLocaleString('pt-BR', { 
                    dateStyle: 'short', 
                    timeStyle: 'medium' 
                  })}</td>
                </tr>
              </tbody>
            </table>
          </Section>

          {/* Ação */}
          <Section style={actionSection}>
            <Text style={actionText}>
              Este alarme requer atenção. Acesse o dashboard para mais detalhes.
            </Text>
            <Link href={dashboardUrl} style={button}>
              Acessar Dashboard
            </Link>
          </Section>

          {/* Footer */}
          <Hr style={divider} />
          <Section style={footer}>
            <Text style={footerText}>
              ThermoFlow - Sistema de Monitoramento
              <br />
              Este é um email automático. Não responda.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
};

export default AlarmEmail;

// Styles
const main = {
  backgroundColor: "#f5f5f5",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  padding: "40px 20px",
};

const container = {
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  maxWidth: "600px",
  margin: "0 auto",
  border: "1px solid #e0e0e0",
};

const header = {
  backgroundColor: COMGAS_DARK_BLUE,
  padding: "30px",
  textAlign: "center" as const,
};

const logoImage = {
  display: "block",
  margin: "0 auto 10px",
  maxWidth: "100%",
  height: "auto",
};

const title = {
  color: "#ffffff",
  fontSize: "32px",
  fontWeight: "700",
  margin: "0 0 5px",
  letterSpacing: "2px",
};

const subtitle = {
  color: "rgba(255, 255, 255, 0.8)",
  fontSize: "14px",
  margin: "0",
  fontWeight: "400",
};

const alertSection = {
  padding: "30px",
  textAlign: "center" as const,
  borderBottom: "1px solid #e0e0e0",
};

const severityBadge = {
  display: "inline-block",
  color: "#ffffff",
  padding: "6px 16px",
  borderRadius: "4px",
  fontSize: "12px",
  fontWeight: "700",
  letterSpacing: "1px",
  margin: "0 0 15px",
};

const alertTitle = {
  color: "#1a1a1a",
  fontSize: "24px",
  fontWeight: "600",
  margin: "0 0 10px",
};

const alarmNameStyle = {
  color: "#4a4a4a",
  fontSize: "16px",
  margin: "0 0 15px",
  fontWeight: "500",
};

const alertDescription = {
  color: "#666666",
  fontSize: "14px",
  margin: "0",
  lineHeight: "1.5",
  fontStyle: "italic" as const,
};

const valueSection = {
  padding: "30px",
  textAlign: "center" as const,
  backgroundColor: "#fafafa",
  borderBottom: "1px solid #e0e0e0",
};

const valueLabel = {
  color: "#666666",
  fontSize: "14px",
  fontWeight: "600",
  textTransform: "uppercase" as const,
  letterSpacing: "1px",
  margin: "0 0 10px",
};

const valueNumber = {
  fontSize: "48px",
  fontWeight: "700",
  margin: "0",
  lineHeight: "1",
};

const infoSection = {
  padding: "30px",
  borderBottom: "1px solid #e0e0e0",
};

const infoTable = {
  width: "100%",
  borderCollapse: "collapse" as const,
};

const infoLabel = {
  color: "#666666",
  fontSize: "14px",
  fontWeight: "600",
  padding: "10px 0",
  width: "40%",
  verticalAlign: "top" as const,
};

const infoValue = {
  color: "#1a1a1a",
  fontSize: "14px",
  fontWeight: "400",
  padding: "10px 0",
  verticalAlign: "top" as const,
};

const actionSection = {
  padding: "30px",
  textAlign: "center" as const,
};

const actionText = {
  color: "#4a4a4a",
  fontSize: "14px",
  margin: "0 0 20px",
  lineHeight: "1.5",
};

const button = {
  display: "inline-block",
  backgroundColor: COMGAS_BLUE,
  color: "#ffffff",
  padding: "12px 30px",
  textDecoration: "none",
  borderRadius: "4px",
  fontWeight: "600",
  fontSize: "14px",
};

const divider = {
  borderColor: "#e0e0e0",
  margin: "0",
};

const footer = {
  padding: "20px 30px",
  textAlign: "center" as const,
};

const footerText = {
  color: "#999999",
  fontSize: "12px",
  lineHeight: "1.6",
  margin: "0",
};
