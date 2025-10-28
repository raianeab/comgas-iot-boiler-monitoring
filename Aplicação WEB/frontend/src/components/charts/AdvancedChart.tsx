import { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
  Brush,
  ReferenceArea,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface ChartDataPoint {
  time: string;
  timestamp?: string;
  [key: string]: any;
}

interface MetricConfig {
  key: string;
  label: string;
  unit: string;
  color: string;
  enabled: boolean;
  threshold?: number;
}

interface AdvancedChartProps {
  data: ChartDataPoint[];
  previousData?: ChartDataPoint[];
  alerts?: Array<{ timestamp: string; message: string; severity: string }>;
  availableMetrics: MetricConfig[];
  title?: string;
}

export function AdvancedChart({
  data,
  previousData,
  alerts = [],
  availableMetrics,
  title = "Monitoramento em Tempo Real",
}: AdvancedChartProps) {
  const [selectedMetrics, setSelectedMetrics] = useState<MetricConfig[]>(
    availableMetrics.filter((m) => m.enabled)
  );
  const [showPreviousPeriod, setShowPreviousPeriod] = useState(false);
  const [showThresholds, setShowThresholds] = useState(true);
  const [thresholds, setThresholds] = useState<Record<string, number>>(
    Object.fromEntries(
      availableMetrics
        .filter((m) => m.threshold !== undefined)
        .map((m) => [m.key, m.threshold!])
    )
  );
  const [thresholdInputs, setThresholdInputs] = useState<Record<string, string>>(
    Object.fromEntries(
      availableMetrics
        .filter((m) => m.threshold !== undefined)
        .map((m) => [m.key, m.threshold!.toString()])
    )
  );
  const [zoomDomain, setZoomDomain] = useState<[number, number] | null>(null);

  // Combinar dados atuais e anteriores
  const combinedData = useMemo(() => {
    if (!showPreviousPeriod || !previousData) return data;

    return data.map((current, index) => {
      const previous = previousData[index] || {};
      const combined: any = { ...current };

      selectedMetrics.forEach((metric) => {
        if (previous[metric.key] !== undefined) {
          combined[`${metric.key}_prev`] = previous[metric.key];
        }
      });

      return combined;
    });
  }, [data, previousData, showPreviousPeriod, selectedMetrics]);

  // Mapear alertas para posições no gráfico
  const alertMarkers = useMemo(() => {
    return alerts.map((alert) => {
      const dataPoint = data.find((d) => {
        const alertTime = new Date(alert.timestamp).getTime();
        const dataTime = new Date(d.timestamp || d.time).getTime();
        return Math.abs(alertTime - dataTime) < 60000; // 1 minuto de tolerância
      });

      return dataPoint ? { ...alert, time: dataPoint.time } : null;
    }).filter(Boolean);
  }, [alerts, data]);

  const toggleMetric = (metricKey: string) => {
    setSelectedMetrics((prev) => {
      const exists = prev.find((m) => m.key === metricKey);
      if (exists) {
        return prev.filter((m) => m.key !== metricKey);
      } else {
        const metric = availableMetrics.find((m) => m.key === metricKey);
        return metric ? [...prev, metric] : prev;
      }
    });
  };

  const updateThresholdInput = (metricKey: string, inputValue: string) => {
    setThresholdInputs((prev) => ({ ...prev, [metricKey]: inputValue }));
    
    // Atualizar o threshold numérico apenas se for um número válido
    const numValue = parseFloat(inputValue);
    if (!isNaN(numValue) && numValue >= 0) {
      setThresholds((prev) => ({ ...prev, [metricKey]: numValue }));
    }
  };

  const resetZoom = () => {
    setZoomDomain(null);
  };

  const formatXAxis = (value: string) => {
    if (value && value.includes(":") && value.length <= 5) {
      return value;
    }
    const date = new Date(value);
    if (isNaN(date.getTime())) return value || "N/A";
    return date.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || payload.length === 0) return null;

    return (
      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
        <p className="font-semibold text-sm mb-2">{formatXAxis(label)}</p>
        <div className="space-y-1">
          {payload.map((entry: any, index: number) => {
            const isPrevious = entry.dataKey.includes("_prev");
            const metricKey = isPrevious
              ? entry.dataKey.replace("_prev", "")
              : entry.dataKey;
            const metric = availableMetrics.find((m) => m.key === metricKey);

            if (!metric) return null;

            return (
              <div key={index} className="flex items-center gap-2 text-xs">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{
                    backgroundColor: isPrevious
                      ? `${entry.color}80`
                      : entry.color,
                  }}
                />
                <span className="text-muted-foreground">
                  {metric.label}
                  {isPrevious ? " (anterior)" : ""}:
                </span>
                <span className="font-medium">
                  {entry.value.toFixed(metric.key === "gas_m3" ? 4 : 2)}{" "}
                  {metric.unit}
                </span>
              </div>
            );
          })}
        </div>

        {/* Mostrar alertas no tooltip se houver */}
        {alertMarkers.find((a: any) => a?.time === label) && (
          <div className="mt-2 pt-2 border-t border-border">
            <div className="flex items-center gap-1 text-xs text-destructive">
              <AlertTriangle className="h-3 w-3" />
              <span className="font-medium">Alerta</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <CardTitle>{title}</CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Botão de Reset Zoom */}
            {zoomDomain && (
              <Button
                variant="outline"
                size="sm"
                onClick={resetZoom}
                className="gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Zoom
              </Button>
            )}

            {/* Seletor de Métricas */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  Métricas ({selectedMetrics.length})
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80">
                <div className="space-y-4">
                  <h4 className="font-medium text-sm">Selecionar Métricas</h4>
                  <div className="space-y-3">
                    {availableMetrics.map((metric) => (
                      <div
                        key={metric.key}
                        className="flex items-center space-x-2"
                      >
                        <Checkbox
                          id={metric.key}
                          checked={selectedMetrics.some(
                            (m) => m.key === metric.key
                          )}
                          onCheckedChange={() => toggleMetric(metric.key)}
                        />
                        <Label
                          htmlFor={metric.key}
                          className="flex items-center gap-2 cursor-pointer flex-1"
                        >
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: metric.color }}
                          />
                          <span className="text-sm">{metric.label}</span>
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            {/* Configurar Limiares */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  Limiares
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-sm">
                      Configurar Limiares
                    </h4>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="show-thresholds"
                        checked={showThresholds}
                        onCheckedChange={(checked) =>
                          setShowThresholds(checked as boolean)
                        }
                      />
                      <Label
                        htmlFor="show-thresholds"
                        className="text-xs cursor-pointer"
                      >
                        Exibir
                      </Label>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {selectedMetrics.map((metric) => (
                      <div key={metric.key} className="space-y-1">
                        <Label className="text-xs">{metric.label}</Label>
                        <div className="flex items-center gap-2">
                          <Input
                            type="text"
                            inputMode="decimal"
                            value={thresholdInputs[metric.key] || ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              // Permitir vazio, números e ponto decimal
                              if (value === "" || /^[0-9]*\.?[0-9]*$/.test(value)) {
                                updateThresholdInput(metric.key, value);
                              }
                            }}
                            onBlur={(e) => {
                              // Ao sair do campo, formatar o valor se necessário
                              const value = e.target.value;
                              if (value && !isNaN(parseFloat(value))) {
                                const formatted = parseFloat(value).toString();
                                setThresholdInputs((prev) => ({ ...prev, [metric.key]: formatted }));
                              }
                            }}
                            placeholder="Ex: 0.001"
                            className="h-8"
                          />
                          <span className="text-xs text-muted-foreground">
                            {metric.unit}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            {/* Toggle Período Anterior */}
            {previousData && (
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="show-previous"
                  checked={showPreviousPeriod}
                  onCheckedChange={(checked) =>
                    setShowPreviousPeriod(checked as boolean)
                  }
                />
                <Label
                  htmlFor="show-previous"
                  className="text-sm cursor-pointer"
                >
                  Comparar com período anterior
                </Label>
              </div>
            )}
          </div>
        </div>

        {/* Badges de Alertas */}
        {alertMarkers.length > 0 && (
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            <span className="text-sm text-muted-foreground">
              {alertMarkers.length} alerta(s) no período
            </span>
          </div>
        )}
      </CardHeader>

      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart
            data={combinedData}
            margin={{ top: 5, right: 30, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="time"
              tickFormatter={formatXAxis}
              className="text-xs"
              domain={zoomDomain || ["auto", "auto"]}
            />
            <YAxis className="text-xs" />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            {/* Brush para Zoom e Pan */}
            <Brush
              dataKey="time"
              height={30}
              stroke="hsl(var(--primary))"
              tickFormatter={formatXAxis}
            />

            {/* Linhas de Limiar */}
            {showThresholds &&
              selectedMetrics.map((metric) => {
                const threshold = thresholds[metric.key];
                if (threshold === undefined) return null;

                return (
                  <ReferenceLine
                    key={`threshold-${metric.key}`}
                    y={threshold}
                    stroke={metric.color}
                    strokeDasharray="5 5"
                    strokeWidth={2}
                    label={{
                      value: `Limite ${metric.label}`,
                      position: "right",
                      fill: metric.color,
                      fontSize: 12,
                    }}
                  />
                );
              })}

            {/* Marcadores de Alertas */}
            {alertMarkers.map((alert: any, index) => (
              <ReferenceLine
                key={`alert-${index}`}
                x={alert.time}
                stroke="hsl(var(--destructive))"
                strokeWidth={2}
                label={{
                  value: "⚠",
                  position: "top",
                  fill: "hsl(var(--destructive))",
                  fontSize: 16,
                }}
              />
            ))}

            {/* Linhas de Métricas - Período Atual */}
            {selectedMetrics.map((metric) => (
              <Line
                key={metric.key}
                type="monotone"
                dataKey={metric.key}
                stroke={metric.color}
                strokeWidth={2}
                dot={false}
                name={metric.label}
                animationDuration={500}
              />
            ))}

            {/* Linhas de Métricas - Período Anterior */}
            {showPreviousPeriod &&
              selectedMetrics.map((metric) => (
                <Line
                  key={`${metric.key}_prev`}
                  type="monotone"
                  dataKey={`${metric.key}_prev`}
                  stroke={metric.color}
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  name={`${metric.label} (anterior)`}
                  opacity={0.5}
                  animationDuration={500}
                />
              ))}
          </LineChart>
        </ResponsiveContainer>

        {/* Legenda de Funcionalidades */}
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <ZoomIn className="h-3 w-3" />
            <span>Arraste na barra inferior para zoom</span>
          </div>
          <div className="flex items-center gap-1">
            <TrendingUp className="h-3 w-3" />
            <span>Passe o mouse para detalhes</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
