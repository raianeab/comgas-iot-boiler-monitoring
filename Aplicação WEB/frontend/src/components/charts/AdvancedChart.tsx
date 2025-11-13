import { useState, useMemo, useEffect, useRef } from "react";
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
  ReferenceArea,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  AlertTriangle,
  TrendingUp,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useChartInteraction } from "@/hooks/useChartInteraction";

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
  // Hook para pan e zoom interativo
  const { containerRef, visibleRange, zoomLevel, isInteracting, resetView } = useChartInteraction(data.length);
  
  // Carregar métricas selecionadas do localStorage
  const [selectedMetrics, setSelectedMetrics] = useState<MetricConfig[]>(() => {
    try {
      const saved = localStorage.getItem("chart-selected-metrics");
      if (saved) {
        const savedKeys = JSON.parse(saved) as string[];
        // Filtrar apenas métricas que ainda existem em availableMetrics
        return availableMetrics.filter((m) => savedKeys.includes(m.key));
      }
    } catch (error) {
      console.error("Erro ao carregar métricas salvas:", error);
    }
    // Fallback: usar apenas as métricas habilitadas por padrão
    return availableMetrics.filter((m) => m.enabled);
  });

  // Salvar métricas selecionadas no localStorage quando mudarem
  useEffect(() => {
    try {
      const keys = selectedMetrics.map((m) => m.key);
      localStorage.setItem("chart-selected-metrics", JSON.stringify(keys));
    } catch (error) {
      console.error("Erro ao salvar métricas:", error);
    }
  }, [selectedMetrics]);

  const [showPreviousPeriod, setShowPreviousPeriod] = useState(false);

  // Carregar configuração de exibição de limiares
  const [showThresholds, setShowThresholds] = useState(() => {
    try {
      const saved = localStorage.getItem("chart-show-thresholds");
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  // Salvar quando mudar
  useEffect(() => {
    try {
      localStorage.setItem(
        "chart-show-thresholds",
        JSON.stringify(showThresholds)
      );
    } catch (error) {
      console.error("Erro ao salvar showThresholds:", error);
    }
  }, [showThresholds]);
  const [thresholds, setThresholds] = useState<Record<string, number>>(
    Object.fromEntries(
      availableMetrics
        .filter((m) => m.threshold !== undefined)
        .map((m) => [m.key, m.threshold!])
    )
  );
  const [thresholdInputs, setThresholdInputs] = useState<
    Record<string, string>
  >(
    Object.fromEntries(
      availableMetrics
        .filter((m) => m.threshold !== undefined)
        .map((m) => [m.key, m.threshold!.toString()])
    )
  );
  const [zoomDomain, setZoomDomain] = useState<[number, number] | null>(null);

  // Configurações avançadas com persistência
  const [aggregation, setAggregation] = useState<"raw" | "hourly" | "daily">(
    () => {
      try {
        const saved = localStorage.getItem("chart-aggregation");
        return (saved as "raw" | "hourly" | "daily") || "raw";
      } catch {
        return "raw";
      }
    }
  );

  useEffect(() => {
    try {
      localStorage.setItem("chart-aggregation", aggregation);
    } catch (error) {
      console.error("Erro ao salvar aggregation:", error);
    }
  }, [aggregation]);

  const [showMovingAverage, setShowMovingAverage] = useState(() => {
    try {
      const saved = localStorage.getItem("chart-show-moving-average");
      return saved !== null ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        "chart-show-moving-average",
        JSON.stringify(showMovingAverage)
      );
    } catch (error) {
      console.error("Erro ao salvar showMovingAverage:", error);
    }
  }, [showMovingAverage]);

  const [movingAverageWindow, setMovingAverageWindow] = useState(() => {
    try {
      const saved = localStorage.getItem("chart-moving-average-window");
      return saved !== null ? JSON.parse(saved) : 3;
    } catch {
      return 3;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        "chart-moving-average-window",
        JSON.stringify(movingAverageWindow)
      );
    } catch (error) {
      console.error("Erro ao salvar movingAverageWindow:", error);
    }
  }, [movingAverageWindow]);

  const [showDeltaT, setShowDeltaT] = useState(() => {
    try {
      const saved = localStorage.getItem("chart-show-delta-t");
      return saved !== null ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("chart-show-delta-t", JSON.stringify(showDeltaT));
    } catch (error) {
      console.error("Erro ao salvar showDeltaT:", error);
    }
  }, [showDeltaT]);

  const [showBaseline, setShowBaseline] = useState(() => {
    try {
      const saved = localStorage.getItem("chart-show-baseline");
      return saved !== null ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("chart-show-baseline", JSON.stringify(showBaseline));
    } catch (error) {
      console.error("Erro ao salvar showBaseline:", error);
    }
  }, [showBaseline]);

  const [baselines, setBaselines] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem("chart-baselines");
      return saved !== null ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("chart-baselines", JSON.stringify(baselines));
    } catch (error) {
      console.error("Erro ao salvar baselines:", error);
    }
  }, [baselines]);

  // Calcular Delta T (diferença entre temperatura de ida e retorno)
  const dataWithDeltaT = useMemo(() => {
    return data.map((point) => ({
      ...point,
      deltaT: (point.tempIda || 0) - (point.tempRetorno || 0),
    }));
  }, [data]);

  // Calcular média móvel
  const calculateMovingAverage = (
    data: ChartDataPoint[],
    key: string,
    window: number
  ) => {
    return data.map((point, index) => {
      if (index < window - 1) return { ...point, [`${key}_ma`]: null };

      const slice = data.slice(Math.max(0, index - window + 1), index + 1);
      const sum = slice.reduce((acc, p) => acc + (p[key] || 0), 0);
      const avg = sum / slice.length;

      return { ...point, [`${key}_ma`]: avg };
    });
  };

  // Aplicar agregação temporal
  const aggregatedData = useMemo(() => {
    if (aggregation === "raw") return dataWithDeltaT;

    const grouped: Record<string, ChartDataPoint[]> = {};

    dataWithDeltaT.forEach((point) => {
      const date = new Date(point.timestamp || point.time);
      let key: string;

      if (aggregation === "hourly") {
        key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}`;
      } else {
        key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      }

      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(point);
    });

    return Object.entries(grouped).map(([key, points]) => {
      const avg: any = { time: points[0].time, timestamp: points[0].timestamp };

      // Calcular média de cada métrica
      availableMetrics.forEach((metric) => {
        const values = points
          .map((p) => p[metric.key] || 0)
          .filter((v) => v > 0);
        avg[metric.key] =
          values.length > 0
            ? values.reduce((a, b) => a + b, 0) / values.length
            : 0;
      });

      // Calcular média do Delta T
      const deltaTValues = points
        .map((p) => p.deltaT || 0)
        .filter((v) => v > 0);
      avg.deltaT =
        deltaTValues.length > 0
          ? deltaTValues.reduce((a, b) => a + b, 0) / deltaTValues.length
          : 0;

      return avg;
    });
  }, [dataWithDeltaT, aggregation, availableMetrics]);

  // Aplicar média móvel se habilitada
  const dataWithMA = useMemo(() => {
    if (!showMovingAverage) return aggregatedData;

    let result = aggregatedData;
    selectedMetrics.forEach((metric) => {
      result = calculateMovingAverage(result, metric.key, movingAverageWindow);
    });

    if (showDeltaT) {
      result = calculateMovingAverage(result, "deltaT", movingAverageWindow);
    }

    return result;
  }, [
    aggregatedData,
    showMovingAverage,
    movingAverageWindow,
    selectedMetrics,
    showDeltaT,
  ]);

  // Combinar dados atuais e anteriores
  const combinedData = useMemo(() => {
    if (!showPreviousPeriod || !previousData) return dataWithMA;

    return dataWithMA.map((current, index) => {
      const previous = previousData[index] || {};
      const combined: any = { ...current };

      selectedMetrics.forEach((metric) => {
        if (previous[metric.key] !== undefined) {
          combined[`${metric.key}_prev`] = previous[metric.key];
        }
      });

      return combined;
    });
  }, [dataWithMA, previousData, showPreviousPeriod, selectedMetrics]);

  // Aplicar range visível para pan e zoom
  // Throttle agressivo: só atualizar quando mudança for significativa (mais de 3 índices)
  const lastRangeRef = useRef(visibleRange);
  const [throttledVisibleRange, setThrottledVisibleRange] = useState(visibleRange);
  
  // Throttle do visibleRange para evitar re-renders excessivos durante scroll
  useEffect(() => {
    if (!isInteracting) {
      // Se não está interagindo, atualizar imediatamente
      setThrottledVisibleRange(visibleRange);
      lastRangeRef.current = visibleRange;
      return;
    }
    
    // Durante interação, só atualizar se mudança for significativa
    const startDiff = Math.abs(visibleRange.start - lastRangeRef.current.start);
    const endDiff = Math.abs(visibleRange.end - lastRangeRef.current.end);
    const threshold = 5; // Só atualizar se mudou mais de 5 índices (reduz re-renders)
    
    if (startDiff > threshold || endDiff > threshold) {
      setThrottledVisibleRange(visibleRange);
      lastRangeRef.current = visibleRange;
    }
  }, [visibleRange, isInteracting]);
  
  // Quando parar de interagir, sincronizar imediatamente
  useEffect(() => {
    if (!isInteracting && (
      throttledVisibleRange.start !== visibleRange.start || 
      throttledVisibleRange.end !== visibleRange.end
    )) {
      setThrottledVisibleRange(visibleRange);
      lastRangeRef.current = visibleRange;
    }
  }, [isInteracting, visibleRange, throttledVisibleRange]);
  
  // Usar o range throttled para o useMemo (reduz re-renders do Recharts)
  const visibleData = useMemo(() => {
    return combinedData.slice(throttledVisibleRange.start, throttledVisibleRange.end);
  }, [combinedData, throttledVisibleRange.start, throttledVisibleRange.end]);

  // Mapear alertas para posições no gráfico
  const alertMarkers = useMemo(() => {
    return alerts
      .map((alert) => {
        const dataPoint = data.find((d) => {
          const alertTime = new Date(alert.timestamp).getTime();
          const dataTime = new Date(d.timestamp || d.time).getTime();
          return Math.abs(alertTime - dataTime) < 60000; // 1 minuto de tolerância
        });

        return dataPoint ? { ...alert, time: dataPoint.time } : null;
      })
      .filter(Boolean);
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
    // Se o valor já está formatado (contém "/" ou apenas ":"), retornar como está
    if (value && (value.includes("/") || (value.includes(":") && !value.includes("-")))) {
      return value;
    }

    // Caso contrário, é um timestamp ISO que precisa ser formatado
    const date = new Date(value);
    if (isNaN(date.getTime())) return value || "N/A";

    // Determinar formato baseado na agregação e quantidade de dados
    const dataSpan = combinedData.length;

    // Formatação manual para garantir DD/MM
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    
    // Agregação Diária: Mostrar apenas dia/mês
    if (aggregation === "daily") {
      return `${day}/${month}`;
    }

    // Agregação Horária: Mostrar dia/mês + hora
    if (aggregation === "hourly") {
      return `${day}/${month} ${hours}h`;
    }

    // Dados brutos: Decidir baseado na quantidade de pontos
    // Se tiver muitos pontos (> 200), provavelmente é período longo
    if (dataSpan > 200) {
      // Período longo: Mostrar dia/mês
      return `${day}/${month}`;
    } else if (dataSpan > 50) {
      // Período médio: Mostrar dia/mês + hora
      return `${day}/${month} ${hours}h`;
    } else {
      // Período curto (24h): Mostrar apenas hora:minuto
      return `${hours}:${minutes}`;
    }
  };

  const formatTooltipDate = (value: string) => {
    const date = new Date(value);
    if (isNaN(date.getTime())) return value;

    // Formatação manual para garantir DD/MM/YYYY HH:MM
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || payload.length === 0) return null;

    return (
      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg max-w-xs">
        <p className="font-semibold text-sm mb-2">{formatTooltipDate(label)}</p>
        <div className="space-y-1">
          {payload.map((entry: any, index: number) => {
            // Identificar tipo de linha
            const isPrevious = entry.dataKey.includes("_prev");
            const isMA = entry.dataKey.includes("_ma");
            const isDeltaT = entry.dataKey.includes("deltaT");

            let metricKey = entry.dataKey;
            if (isPrevious) metricKey = metricKey.replace("_prev", "");
            if (isMA) metricKey = metricKey.replace("_ma", "");

            // Delta T tem tratamento especial
            if (isDeltaT) {
              return (
                <div key={index} className="flex items-center gap-2 text-xs">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: "#10b981" }}
                  />
                  <span className="text-muted-foreground">
                    Delta T{isMA ? ` (MA${movingAverageWindow})` : ""}:
                  </span>
                  <span className="font-medium">
                    {entry.value.toFixed(1)} °C
                  </span>
                </div>
              );
            }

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
                  {isPrevious ? " (anterior)" : ""}
                  {isMA ? ` (MA${movingAverageWindow})` : ""}:
                </span>
                <span className="font-medium">
                  {entry.value.toFixed(metric.key === "m3" ? 4 : 2)}{" "}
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
                    <h4 className="font-medium text-sm">Configurar Limiares</h4>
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
                              if (
                                value === "" ||
                                /^[0-9]*\.?[0-9]*$/.test(value)
                              ) {
                                updateThresholdInput(metric.key, value);
                              }
                            }}
                            onBlur={(e) => {
                              // Ao sair do campo, formatar o valor se necessário
                              const value = e.target.value;
                              if (value && !isNaN(parseFloat(value))) {
                                const formatted = parseFloat(value).toString();
                                setThresholdInputs((prev) => ({
                                  ...prev,
                                  [metric.key]: formatted,
                                }));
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

            {/* Configurações Avançadas */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  Avançado
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-96">
                <div className="space-y-4">
                  <h4 className="font-medium text-sm">
                    Configurações Avançadas
                  </h4>

                  {/* Agregação Temporal */}
                  <div className="space-y-2">
                    <Label className="text-xs font-medium">
                      Agregação Temporal
                    </Label>
                    <div className="flex gap-2">
                      <Button
                        variant={aggregation === "raw" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setAggregation("raw")}
                        className="flex-1"
                      >
                        Bruto
                      </Button>
                      <Button
                        variant={
                          aggregation === "hourly" ? "default" : "outline"
                        }
                        size="sm"
                        onClick={() => setAggregation("hourly")}
                        className="flex-1"
                      >
                        Horário
                      </Button>
                      <Button
                        variant={
                          aggregation === "daily" ? "default" : "outline"
                        }
                        size="sm"
                        onClick={() => setAggregation("daily")}
                        className="flex-1"
                      >
                        Diário
                      </Button>
                    </div>
                  </div>

                  {/* Média Móvel */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-medium">Média Móvel</Label>
                      <Checkbox
                        id="show-ma"
                        checked={showMovingAverage}
                        onCheckedChange={(checked) =>
                          setShowMovingAverage(checked as boolean)
                        }
                      />
                    </div>
                    {showMovingAverage && (
                      <div className="flex items-center gap-2">
                        <Label className="text-xs">Janela:</Label>
                        <Input
                          type="number"
                          min="2"
                          max="20"
                          value={movingAverageWindow}
                          onChange={(e) =>
                            setMovingAverageWindow(
                              parseInt(e.target.value) || 3
                            )
                          }
                          className="h-8 w-20"
                        />
                        <span className="text-xs text-muted-foreground">
                          pontos
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Delta T */}
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">
                        Delta T (ΔT)
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Diferença entre T_ida e T_retorno
                      </p>
                    </div>
                    <Checkbox
                      id="show-delta-t"
                      checked={showDeltaT}
                      onCheckedChange={(checked) =>
                        setShowDeltaT(checked as boolean)
                      }
                    />
                  </div>

                  {/* Baseline */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-medium">
                        Linha de Baseline/Meta
                      </Label>
                      <Checkbox
                        id="show-baseline"
                        checked={showBaseline}
                        onCheckedChange={(checked) =>
                          setShowBaseline(checked as boolean)
                        }
                      />
                    </div>
                    {showBaseline && (
                      <div className="space-y-2">
                        {selectedMetrics.map((metric) => (
                          <div
                            key={`baseline-${metric.key}`}
                            className="flex items-center gap-2"
                          >
                            <Label className="text-xs w-24">
                              {metric.label}:
                            </Label>
                            <Input
                              type="text"
                              inputMode="decimal"
                              value={baselines[metric.key] || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                if (
                                  value === "" ||
                                  /^[0-9]*\.?[0-9]*$/.test(value)
                                ) {
                                  setBaselines((prev) => ({
                                    ...prev,
                                    [metric.key]:
                                      value === "" ? 0 : parseFloat(value) || 0,
                                  }));
                                }
                              }}
                              placeholder="Meta"
                              className="h-8 flex-1"
                            />
                            <span className="text-xs text-muted-foreground w-12">
                              {metric.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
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
        {/* Barra de ferramentas acima do gráfico */}
        <div className="flex items-center justify-between mb-3 pb-3 border-b">
          {/* Instruções de interação */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            {typeof window !== 'undefined' && window.innerWidth < 768 ? (
              <div className="flex items-center gap-2">
                <span>👆 Arraste para navegar</span>
                {zoomLevel !== 1 && (
                  <span className="text-primary font-medium">Zoom {zoomLevel.toFixed(1)}x</span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  ⌨️ <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">Shift</kbd>
                  <span>+ Scroll = Pan</span>
                </span>
                <span className="flex items-center gap-1">
                  ⌨️ <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">Ctrl</kbd>
                  <span>+ Scroll = Zoom</span>
                </span>
              </div>
            )}
          </div>

          {/* Controles à direita */}
          <div className="flex items-center gap-3">
            {/* Indicador de zoom */}
            {zoomLevel !== 1 && (
              <div className="px-2 py-1 bg-muted/50 rounded text-xs font-medium">
                Zoom: {zoomLevel.toFixed(1)}x
              </div>
            )}
            
            {/* Botão de reset */}
            <Button
              variant="outline"
              size="sm"
              onClick={resetView}
              className="h-8"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              {typeof window !== 'undefined' && window.innerWidth < 768 ? 'Reset' : 'Resetar Zoom'}
            </Button>
          </div>
        </div>

        <div className="relative">

          <div 
            ref={containerRef} 
            className={typeof window !== 'undefined' && window.innerWidth < 768 ? "touch-pan-x" : "cursor-grab active:cursor-grabbing"}
            style={{ willChange: 'transform', touchAction: 'pan-x' }}
          >
            <ResponsiveContainer width="100%" height={400}>
              <LineChart
                data={visibleData}
                margin={{ top: 40, right: 30, left: 0, bottom: 5 }}
              >
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="time"
                tickFormatter={formatXAxis}
                className="text-xs"
                domain={zoomDomain || ["auto", "auto"]}
                interval="preserveStartEnd"
                minTickGap={50}
              />
              <YAxis className="text-xs" />
              <Tooltip content={<CustomTooltip />} />
              <Legend />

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
                  isAnimationActive={!isInteracting}
                  animationDuration={isInteracting ? 0 : 1500}
                  animationEasing="ease-in-out"
                />
              ))}

              {/* Linhas de Baseline/Meta */}
              {showBaseline &&
                selectedMetrics.map((metric) => {
                  const baseline = baselines[metric.key];
                  if (!baseline) return null;

                  return (
                    <ReferenceLine
                      key={`baseline-${metric.key}`}
                      y={baseline}
                      stroke={metric.color}
                      strokeDasharray="10 5"
                      strokeWidth={2}
                      opacity={0.7}
                      label={{
                        value: `Meta ${metric.label}`,
                        position: "left",
                        fill: metric.color,
                        fontSize: 11,
                      }}
                    />
                  );
                })}

              {/* Linha Delta T */}
              {showDeltaT && (
                <Line
                  key="deltaT"
                  type="monotone"
                  dataKey="deltaT"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={false}
                  name="Delta T (ΔT)"
                  isAnimationActive={!isInteracting}
                  animationDuration={isInteracting ? 0 : 1500}
                  animationEasing="ease-in-out"
                />
              )}

              {/* Linhas de Média Móvel */}
              {showMovingAverage &&
                selectedMetrics.map((metric) => (
                  <Line
                    key={`${metric.key}_ma`}
                    type="monotone"
                    dataKey={`${metric.key}_ma`}
                    stroke={metric.color}
                    strokeWidth={3}
                    strokeDasharray="3 3"
                    dot={false}
                    name={`${metric.label} (MA${movingAverageWindow})`}
                    opacity={0.8}
                    isAnimationActive={!isInteracting}
                    animationDuration={isInteracting ? 0 : 1500}
                    animationEasing="ease-in-out"
                  />
                ))}

              {showMovingAverage && showDeltaT && (
                <Line
                  key="deltaT_ma"
                  type="monotone"
                  dataKey="deltaT_ma"
                  stroke="#10b981"
                  strokeWidth={3}
                  strokeDasharray="3 3"
                  dot={false}
                  name={`Delta T (MA${movingAverageWindow})`}
                  opacity={0.8}
                  isAnimationActive={!isInteracting}
                  animationDuration={isInteracting ? 0 : 1500}
                  animationEasing="ease-in-out"
                />
              )}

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
                    isAnimationActive={!isInteracting}
                    animationDuration={isInteracting ? 0 : 1500}
                    animationEasing="ease-in-out"
                  />
                ))}
            </LineChart>
          </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
