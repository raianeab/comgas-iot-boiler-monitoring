import { useEffect, useMemo, useRef, useState } from "react";
import { DateRange } from "react-day-picker";
import { format, startOfMonth, subMonths, subYears } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useQuery } from "@tanstack/react-query";
import {
  LineChart as RechartsLineChart,
  Line,
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  CalendarRange,
  SlidersHorizontal,
  RefreshCw,
  Layers,
  BarChart3 as BarIcon,
  LineChart as LineIcon,
  GitCompare,
  Filter,
  AlertCircle,
  DollarSign,
  CalendarDays,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
  import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
  import { Badge } from "@/components/ui/badge";
  import { Skeleton } from "@/components/ui/skeleton";
  import { Alert, AlertDescription } from "@/components/ui/alert";
  import { useDevices } from "@/hooks/useDevices";
  import { EfficiencyIndicators } from "@/components/dashboard/EfficiencyIndicators";
  import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
  

type MetricKey = "cost" | "gas" | "energy";
type ComparisonMode = "year_over_year" | "previous_period" | "custom_range" | "custom_device" | "none";
type Granularity = "month" | "week" | "day";

interface AggregatedEntry {
  label: string;
  date: Date;
  metrics: Record<MetricKey | "readings", number>;
  perDevice: Record<string, Record<MetricKey | "readings", number>>;
}

interface BreakdownBucketSummary {
  label: string;
  totals: Record<MetricKey | "readings", number>;
}

const CHART_COLORS = ["#2563eb", "#f97316", "#10b981", "#8b5cf6", "#ef4444", "#0ea5e9", "#22c55e"];

const METRIC_LABELS: Record<MetricKey, string> = {
  cost: "Custo (R$)",
  gas: "Gás (m³)",
  energy: "Energia (kWh)",
};

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const formatNumber = (value: number, decimals = 2) =>
  value.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });

const toDateParam = (date?: Date) => (date ? format(date, "yyyy-MM-dd") : undefined);

const formatRangeLabel = (range: DateRange | undefined, granularity: Granularity): string | null => {
  if (!range?.from || !range.to) return null;
  if (granularity === "month") {
    return format(range.from, "LLLL 'de' yyyy", { locale: ptBR });
  }
  if (granularity === "week") {
    return `${format(range.from, "dd/MM", { locale: ptBR })} — ${format(range.to, "dd/MM", { locale: ptBR })}`;
  }
  return format(range.from, "dd/MM/yyyy", { locale: ptBR });
};

const ensureRange = (range?: DateRange): DateRange | undefined => {
  if (!range?.from) return undefined;
  if (range.to) return range;
  return { from: range.from, to: range.from };
};

const getDefaultPrimaryRange = (): DateRange => {
  const end = new Date();
  const start = subMonths(startOfMonth(end), 5);
  return { from: start, to: end };
};

const getDefaultComparisonRange = (primary: DateRange | undefined): DateRange | undefined => {
  if (!primary?.from || !primary.to) return undefined;
  const from = subMonths(primary.from, 12);
  const to = subMonths(primary.to, 12);
  return { from, to };
};

const BASE_COMPARISON_MODE_OPTIONS: { value: ComparisonMode; label: string }[] = [
  { value: "year_over_year", label: "Mesmo período do ano anterior" },
];

const granularityOptions: { value: Granularity; label: string }[] = [
  { value: "month", label: "Mensal" },
  { value: "week", label: "Semanal" },
  { value: "day", label: "Diário" },
];

const metricOptions: { value: MetricKey; label: string }[] = [
  { value: "cost", label: "Custo" },
  { value: "gas", label: "Gás" },
  { value: "energy", label: "Energia" },
];

const STORAGE_KEY = "cost-analysis-filters";

interface StoredFilters {
  selectedDevices?: string[];
  comparisonDevices?: string[];
  comparisonMode?: ComparisonMode;
  granularity?: Granularity;
  activeMetric?: MetricKey;
  chartType?: "line" | "bar";
  viewMode?: "aggregated" | "devices";
  primaryRange?: { from?: string | null; to?: string | null };
  comparisonRange?: { from?: string | null; to?: string | null };
  comparisonOffsets?: number[];
}

function loadSavedFilters(): StoredFilters | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredFilters) : null;
  } catch {
    return null;
  }
}

export default function CostAnalysis() {
  const { data: devicesData } = useDevices();
  const devices = devicesData?.devices ?? [];
  const hasMultipleDevices = devices.length > 1;
  const savedFiltersRef = useRef<StoredFilters | null>(typeof window !== "undefined" ? loadSavedFilters() : null);
  const savedFilters = savedFiltersRef.current;

  const [selectedDevices, setSelectedDevices] = useState<string[]>(
    () => savedFilters?.selectedDevices ?? []
  );
  const [comparisonDevices, setComparisonDevices] = useState<string[]>(
    () => savedFilters?.comparisonDevices ?? []
  );
  const [primaryRange, setPrimaryRange] = useState<DateRange>(() => {
    if (savedFilters?.primaryRange?.from) {
      return {
        from: new Date(savedFilters.primaryRange.from),
        to: savedFilters.primaryRange.to ? new Date(savedFilters.primaryRange.to) : undefined,
      };
    }
    return getDefaultPrimaryRange();
  });
  const [comparisonRange, setComparisonRange] = useState<DateRange | undefined>(() => {
    if (savedFilters?.comparisonRange?.from) {
      return {
        from: savedFilters.comparisonRange.from ? new Date(savedFilters.comparisonRange.from) : undefined,
        to: savedFilters.comparisonRange.to ? new Date(savedFilters.comparisonRange.to) : undefined,
      };
    }
    return getDefaultComparisonRange(getDefaultPrimaryRange());
  });
  const [comparisonMode, setComparisonMode] = useState<ComparisonMode>(
    () => savedFilters?.comparisonMode ?? "none"
  );
  const [granularity, setGranularity] = useState<Granularity>(
    () => savedFilters?.granularity ?? "month"
  );
  const [activeMetric, setActiveMetric] = useState<MetricKey>(
    () => savedFilters?.activeMetric ?? "cost"
  );
  const [chartType, setChartType] = useState<"line" | "bar">(
    () => savedFilters?.chartType ?? "line"
  );
  const [viewMode, setViewMode] = useState<"aggregated" | "devices">(
    () => savedFilters?.viewMode ?? "aggregated"
  );
  const [comparisonOffsets, setComparisonOffsets] = useState<number[]>(() => savedFilters?.comparisonOffsets ?? []);

  useEffect(() => {
    if (devices.length === 0) return;
    const deviceIds = devices.map((device) => String(device.id));

    setSelectedDevices((prev) => {
      const filtered = prev.filter((id) => deviceIds.includes(id));
      if (filtered.length === 0) {
        return [deviceIds[0]];
      }
      if (filtered.length === prev.length && filtered.every((id, index) => id === prev[index])) {
        return prev;
      }
      return filtered;
    });

    setComparisonDevices((prev) => {
      const filtered = prev.filter((id) => deviceIds.includes(id));
      if (filtered.length === prev.length && filtered.every((id, index) => id === prev[index])) {
        return prev;
      }
      return filtered;
    });
  }, [devices]);

  useEffect(() => {
    if (!hasMultipleDevices && comparisonMode === "custom_device") {
      setComparisonMode("year_over_year");
    }
  }, [hasMultipleDevices, comparisonMode]);

  useEffect(() => {
    if (!hasMultipleDevices && viewMode === "devices") {
      setViewMode("aggregated");
    }
  }, [hasMultipleDevices, viewMode]);

  useEffect(() => {
    if (comparisonMode !== "custom_device" && comparisonDevices.length > 0) {
      setComparisonDevices([]);
    }
    if (comparisonMode === "custom_range" && (!comparisonRange?.from || !comparisonRange.to)) {
      const fallback = getDefaultComparisonRange(ensureRange(primaryRange));
      if (fallback) setComparisonRange(fallback);
    }
    if (comparisonMode === "year_over_year") {
      setComparisonRange(getDefaultComparisonRange(ensureRange(primaryRange)));
    }
    if (comparisonMode === "previous_period") {
      const primary = ensureRange(primaryRange);
      if (primary?.from && primary.to) {
        const diffMs = primary.to.getTime() - primary.from.getTime();
        const prevEnd = new Date(primary.from.getTime());
        const prevStart = new Date(prevEnd.getTime() - diffMs);
        setComparisonRange({ from: prevStart, to: prevEnd });
      }
    }
  }, [comparisonMode, primaryRange, comparisonDevices.length]);

  const ensureSelectedDevices = useMemo(() => {
    if (selectedDevices.length === 0 && devices.length > 0) {
      return [String(devices[0].id)];
    }
    return selectedDevices;
  }, [selectedDevices, devices]);

  const comparisonModeOptions = useMemo(() => {
    return hasMultipleDevices
      ? BASE_COMPARISON_MODE_OPTIONS
      : BASE_COMPARISON_MODE_OPTIONS.filter((option) => option.value !== "custom_device");
  }, [hasMultipleDevices]);

  useEffect(() => {
    const allowedModes = comparisonModeOptions.map((option) => option.value);
    if (!allowedModes.includes(comparisonMode)) {
      setComparisonMode(allowedModes[0] ?? "year_over_year");
    }
  }, [comparisonMode, comparisonModeOptions]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const payload: StoredFilters = {
      selectedDevices,
      comparisonDevices,
      comparisonMode,
      granularity,
      activeMetric,
      chartType,
      viewMode,
      primaryRange: {
        from: primaryRange?.from ? primaryRange.from.toISOString() : null,
        to: primaryRange?.to ? primaryRange.to.toISOString() : null,
      },
      comparisonRange: comparisonRange
        ? {
            from: comparisonRange.from ? comparisonRange.from.toISOString() : null,
            to: comparisonRange.to ? comparisonRange.to.toISOString() : null,
          }
        : undefined,
      comparisonOffsets,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [
    selectedDevices,
    comparisonDevices,
    comparisonMode,
    granularity,
    activeMetric,
    chartType,
    viewMode,
    primaryRange,
    comparisonRange,
    comparisonOffsets,
  ]);

  const historicalFilters = useMemo(() => {
    const range = ensureRange(primaryRange);
    const comparison = ensureRange(comparisonRange);
    return {
      deviceIds: ensureSelectedDevices.slice().sort(),
      startDate: range?.from ? toDateParam(range.from) : undefined,
      endDate: range?.to ? toDateParam(range.to) : undefined,
      comparisonMode,
      comparisonStart:
        comparisonMode === "custom_range" && comparison?.from ? toDateParam(comparison.from) : undefined,
      comparisonEnd:
        comparisonMode === "custom_range" && comparison?.to ? toDateParam(comparison.to) : undefined,
      comparisonDeviceIds:
        comparisonMode === "custom_device" ? comparisonDevices.slice().sort() : undefined,
      granularity,
      metric: activeMetric,
    };
  }, [ensureSelectedDevices, primaryRange, comparisonRange, comparisonMode, comparisonDevices, granularity, activeMetric]);

  const breakdownFilters = useMemo(() => {
    const range = ensureRange(primaryRange);
    const comparison = ensureRange(comparisonRange);
    return {
      deviceIds: ensureSelectedDevices.slice().sort(),
      startDate: range?.from ? toDateParam(range.from) : undefined,
      endDate: range?.to ? toDateParam(range.to) : undefined,
      comparisonMode,
      comparisonStart:
        comparisonMode === "custom_range" && comparison?.from ? toDateParam(comparison.from) : undefined,
      comparisonEnd:
        comparisonMode === "custom_range" && comparison?.to ? toDateParam(comparison.to) : undefined,
      comparisonDeviceIds:
        comparisonMode === "custom_device" ? comparisonDevices.slice().sort() : undefined,
      metric: activeMetric,
    };
  }, [
    ensureSelectedDevices,
    primaryRange,
    comparisonRange,
    comparisonMode,
    comparisonDevices,
    activeMetric,
  ]);

  const efficiencyFilters = useMemo(() => {
    return {
      deviceIds: ensureSelectedDevices.slice().sort(),
      comparisonMode,
      comparisonDeviceIds:
        comparisonMode === "custom_device" ? comparisonDevices.slice().sort() : undefined,
    };
  }, [ensureSelectedDevices, comparisonMode, comparisonDevices]);

  const { data: historicalData, isLoading: historicalLoading } = useQuery({
    queryKey: ["historicalCosts", historicalFilters],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (historicalFilters.deviceIds.length > 0) {
        params.append("deviceId", historicalFilters.deviceIds.join(","));
      }
      if (historicalFilters.startDate) params.append("startDate", historicalFilters.startDate);
      if (historicalFilters.endDate) params.append("endDate", historicalFilters.endDate);
      params.append("comparisonMode", historicalFilters.comparisonMode);
      if (historicalFilters.comparisonStart)
        params.append("comparisonStart", historicalFilters.comparisonStart);
      if (historicalFilters.comparisonEnd)
        params.append("comparisonEnd", historicalFilters.comparisonEnd);
      if (
        historicalFilters.comparisonDeviceIds &&
        historicalFilters.comparisonDeviceIds.length > 0
      ) {
        params.append("comparisonDeviceId", historicalFilters.comparisonDeviceIds.join(","));
      }
      if (historicalFilters.granularity) params.append("granularity", historicalFilters.granularity);

      const response = await fetch(`${API_URL}/api/cost-analysis/historical?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Erro ao buscar dados históricos");
      return response.json();
    },
    enabled: ensureSelectedDevices.length > 0,
  });

  const { data: multiComparisonData } = useQuery({
    queryKey: ["multiComparisons", ensureSelectedDevices, primaryRange, comparisonOffsets, granularity, activeMetric],
    queryFn: async () => {
      if (!primaryRange?.from || !primaryRange?.to || comparisonOffsets.length === 0) return [] as Array<{ offset: number; series: any[] }>;
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");
      const fromStr = toDateParam(primaryRange.from)!;
      const toStr = toDateParam(primaryRange.to)!;
      const results: Array<{ offset: number; series: any[] }> = [];
      for (const offset of comparisonOffsets) {
        const compStart = toDateParam(subYears(primaryRange.from, offset))!;
        const compEnd = toDateParam(subYears(primaryRange.to!, offset))!;
        const params = new URLSearchParams();
        if (ensureSelectedDevices.length > 0) {
          params.append("deviceId", ensureSelectedDevices.join(","));
        }
        params.append("startDate", fromStr);
        params.append("endDate", toStr);
        params.append("comparisonMode", "custom_range");
        params.append("comparisonStart", compStart);
        params.append("comparisonEnd", compEnd);
        params.append("granularity", granularity);
        const response = await fetch(`${API_URL}/api/cost-analysis/historical?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) continue;
        const json = await response.json();
        const series = json?.datasets?.comparison?.series ?? [];
        results.push({ offset, series });
      }
      return results;
    },
    enabled: ensureSelectedDevices.length > 0,
  });

  const { data: breakdownData, isLoading: breakdownLoading } = useQuery({
    queryKey: ["costBreakdown", breakdownFilters],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (breakdownFilters.deviceIds.length > 0) {
        params.append("deviceId", breakdownFilters.deviceIds.join(","));
      }
      if (breakdownFilters.startDate) params.append("startDate", breakdownFilters.startDate);
      if (breakdownFilters.endDate) params.append("endDate", breakdownFilters.endDate);
      params.append("comparisonMode", breakdownFilters.comparisonMode);
      if (breakdownFilters.comparisonStart)
        params.append("comparisonStart", breakdownFilters.comparisonStart);
      if (breakdownFilters.comparisonEnd)
        params.append("comparisonEnd", breakdownFilters.comparisonEnd);
      if (
        breakdownFilters.comparisonDeviceIds &&
        breakdownFilters.comparisonDeviceIds.length > 0
      ) {
        params.append("comparisonDeviceId", breakdownFilters.comparisonDeviceIds.join(","));
      }

      const response = await fetch(`${API_URL}/api/cost-analysis/breakdown?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Erro ao buscar breakdown");
      return response.json();
    },
    enabled: ensureSelectedDevices.length > 0,
  });

  const { data: efficiencyData, isLoading: efficiencyLoading } = useQuery({
    queryKey: ["efficiencyMetrics", efficiencyFilters],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (efficiencyFilters.deviceIds.length > 0) {
        params.append("deviceId", efficiencyFilters.deviceIds.join(","));
      }
      if (efficiencyFilters.startDate) params.append("startDate", efficiencyFilters.startDate);
      if (efficiencyFilters.endDate) params.append("endDate", efficiencyFilters.endDate);
      params.append("comparisonMode", efficiencyFilters.comparisonMode);
      if (efficiencyFilters.comparisonStart)
        params.append("comparisonStart", efficiencyFilters.comparisonStart);
      if (efficiencyFilters.comparisonEnd)
        params.append("comparisonEnd", efficiencyFilters.comparisonEnd);
      if (
        efficiencyFilters.comparisonDeviceIds &&
        efficiencyFilters.comparisonDeviceIds.length > 0
      ) {
        params.append("comparisonDeviceId", efficiencyFilters.comparisonDeviceIds.join(","));
      }

      const response = await fetch(`${API_URL}/api/cost-analysis/efficiency?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Erro ao buscar métricas de eficiência");
      return response.json();
    },
    enabled: ensureSelectedDevices.length > 0,
  });

  const aggregatedPrimary = useMemo<AggregatedEntry[]>(() => {
    if (!historicalData?.datasets?.primary?.series) return [];
    const map = new Map<number, AggregatedEntry>();

    historicalData.datasets.primary.series.forEach((series: any) => {
      series.data.forEach((point: any) => {
        const date = new Date(point.periodStart);
        const key = date.getTime();
        if (!map.has(key)) {
          map.set(key, {
            label: point.label,
            date,
            metrics: { cost: 0, gas: 0, energy: 0, readings: 0 },
            perDevice: {},
          });
        }
        const entry = map.get(key)!;
        entry.metrics.cost += point.metrics.cost ?? 0;
        entry.metrics.gas += point.metrics.gas ?? 0;
        entry.metrics.energy += point.metrics.energy ?? 0;
        entry.metrics.readings += point.metrics.readings ?? 0;
        const deviceName = series.deviceName ?? `Dispositivo ${series.deviceId}`;
        if (!entry.perDevice[deviceName]) {
          entry.perDevice[deviceName] = { cost: 0, gas: 0, energy: 0, readings: 0 };
        }
        entry.perDevice[deviceName].cost += point.metrics.cost ?? 0;
        entry.perDevice[deviceName].gas += point.metrics.gas ?? 0;
        entry.perDevice[deviceName].energy += point.metrics.energy ?? 0;
        entry.perDevice[deviceName].readings += point.metrics.readings ?? 0;
      });
    });

    return Array.from(map.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [historicalData]);

  const aggregatedComparisonsByOffset = useMemo(() => {
    const result: Record<number, AggregatedEntry[]> = {};
    (multiComparisonData || []).forEach(({ offset, series }) => {
      const map = new Map<number, AggregatedEntry>();
      series.forEach((s: any) => {
        s?.data?.forEach((point: any, index: number) => {
          const date = new Date(point.periodStart);
          const key = index;
          if (!map.has(key)) {
            map.set(key, {
              label: point.label,
              date,
              metrics: { cost: 0, gas: 0, energy: 0, readings: 0 },
              perDevice: {},
            });
          }
          const entry = map.get(key)!;
          entry.metrics.cost += point.metrics.cost ?? 0;
          entry.metrics.gas += point.metrics.gas ?? 0;
          entry.metrics.energy += point.metrics.energy ?? 0;
          entry.metrics.readings += point.metrics.readings ?? 0;
          const deviceName = s.deviceName ?? `Comparativo ${s.deviceId}`;
          if (!entry.perDevice[deviceName]) {
            entry.perDevice[deviceName] = { cost: 0, gas: 0, energy: 0, readings: 0 };
          }
          entry.perDevice[deviceName].cost += point.metrics.cost ?? 0;
          entry.perDevice[deviceName].gas += point.metrics.gas ?? 0;
          entry.perDevice[deviceName].energy += point.metrics.energy ?? 0;
          entry.perDevice[deviceName].readings += point.metrics.readings ?? 0;
        });
      });
      result[offset] = Array.from(map.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
    });
    return result;
  }, [multiComparisonData]);

  const chartData = useMemo(() => {
    if (aggregatedPrimary.length === 0) return [];
    return aggregatedPrimary.map((entry, index) => {
      const base: Record<string, number | string> = {
        label: entry.label,
        value:
          activeMetric === "cost"
            ? entry.metrics.cost
            : activeMetric === "gas"
            ? entry.metrics.gas
            : entry.metrics.energy,
      };
      if (viewMode === "devices" && hasMultipleDevices) {
        Object.entries(entry.perDevice).forEach(([deviceName, metrics]) => {
          base[deviceName] =
            activeMetric === "cost"
              ? metrics.cost
              : activeMetric === "gas"
              ? metrics.gas
              : metrics.energy;
        });
      }
      Object.entries(aggregatedComparisonsByOffset).forEach(([offsetStr, entries]) => {
        const compEntry = entries[index];
        if (compEntry) {
          const key = `comparison_${offsetStr}y`;
          base[key] =
            activeMetric === "cost"
              ? compEntry.metrics.cost
              : activeMetric === "gas"
              ? compEntry.metrics.gas
              : compEntry.metrics.energy;
        }
      });
      return base;
    });
  }, [aggregatedPrimary, aggregatedComparisonsByOffset, activeMetric, viewMode, hasMultipleDevices]);

  const breakdownPrimary = useMemo(() => {
    if (!breakdownData?.primary) return null;
    return {
      periodOfDay:
        breakdownData.primary.periodOfDay?.map((item: any) => ({
          label: item.label,
          totals: item.totals,
        })) ?? [],
      dayOfWeek:
        breakdownData.primary.dayOfWeek?.map((item: any) => ({
          label: item.label,
          totals: item.totals,
        })) ?? [],
      hourOfDay:
        breakdownData.primary.hourOfDay?.map((item: any) => ({
          label: item.label,
          totals: item.totals,
        })) ?? [],
      devices:
        breakdownData.primary.devices?.map((item: any) => ({
          label: item.label,
          totals: item.totals,
        })) ?? [],
    };
  }, [breakdownData]);

  const breakdownComparisonMap = useMemo(() => {
    if (!breakdownData?.comparison) return null;
    const map = new Map<string, BreakdownBucketSummary>();
    breakdownData.comparison.devices?.forEach((item: any) => {
      map.set(`devices|${item.label}`, { label: item.label, totals: item.totals });
    });
    breakdownData.comparison.periodOfDay?.forEach((item: any) => {
      map.set(`period|${item.label}`, { label: item.label, totals: item.totals });
    });
    breakdownData.comparison.dayOfWeek?.forEach((item: any) => {
      map.set(`day|${item.label}`, { label: item.label, totals: item.totals });
    });
    breakdownData.comparison.hourOfDay?.forEach((item: any) => {
      map.set(`hour|${item.label}`, { label: item.label, totals: item.totals });
    });
    return map;
  }, [breakdownData]);

  const breakdownChartBuilder = (
    data: BreakdownBucketSummary[] | undefined,
    type: "period" | "day" | "hour" | "devices"
  ) => {
    if (!data) return [];
    return data.map((item) => {
      const base: Record<string, number | string> = {
        label: item.label,
        primary:
          activeMetric === "cost"
            ? item.totals.cost ?? 0
            : activeMetric === "gas"
            ? item.totals.gas ?? 0
            : item.totals.energy ?? 0,
      };
      const comparison =
        breakdownComparisonMap?.get(`${type}|${item.label}`) ??
        breakdownComparisonMap?.get(`${type}|${item.label.toLowerCase()}`);
      if (comparison) {
        base.comparison =
          activeMetric === "cost"
            ? comparison.totals.cost ?? 0
            : activeMetric === "gas"
            ? comparison.totals.gas ?? 0
            : comparison.totals.energy ?? 0;
      }
      return base;
    });
  };

  const periodChartData = breakdownChartBuilder(breakdownPrimary?.periodOfDay, "period");
  const dayChartData = breakdownChartBuilder(breakdownPrimary?.dayOfWeek, "day");
  const hourChartData = breakdownChartBuilder(breakdownPrimary?.hourOfDay, "hour");
  const deviceChartData = breakdownChartBuilder(breakdownPrimary?.devices, "devices");

  const chartMetricFormatter =
    activeMetric === "cost"
      ? formatCurrency
      : (value: number) => formatNumber(value, activeMetric === "gas" ? 3 : 2);

  const breakdownFormatter =
    activeMetric === "cost"
      ? formatCurrency
      : (value: number) => formatNumber(value, activeMetric === "gas" ? 3 : 2);

  const toggleDeviceSelection = (id: string) => {
    setSelectedDevices((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const toggleComparisonDevice = (id: string) => {
    setComparisonDevices((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const applyQuickRange = (months: number) => {
    const end = new Date();
    const start = startOfMonth(subMonths(end, months - 1));
    setPrimaryRange({ from: start, to: end });
  };

  const devicesSelectedNames = ensureSelectedDevices
    .map((id) => devices.find((device) => String(device.id) === id)?.name ?? `Dispositivo ${id}`)
    .join(", ");

  const comparisonDevicesNames = comparisonDevices
    .map((id) => devices.find((device) => String(device.id) === id)?.name ?? `Dispositivo ${id}`)
    .join(", ");

  const historicalComparisonSummary = historicalData?.datasets?.comparison?.metricsComparison ?? null;
  const primaryTotals = historicalData?.datasets?.primary?.totals ?? null;
  const comparisonTotals = historicalData?.datasets?.comparison?.totals ?? null;

  const currentPeriodLabel = useMemo(() => {
    return formatRangeLabel(ensureRange(primaryRange), granularity);
  }, [primaryRange, granularity]);

  const comparisonReferenceLabel = useMemo(() => {
    return formatRangeLabel(ensureRange(comparisonRange), granularity);
  }, [comparisonRange, granularity]);

  const metricSummaryCards = [
    {
      key: "cost" as MetricKey,
      title: "Custo Total",
      primary: primaryTotals?.cost ?? 0,
      comparison: comparisonTotals?.cost ?? 0,
      difference: historicalComparisonSummary?.cost?.difference ?? 0,
      percent: historicalComparisonSummary?.cost?.percentDifference ?? 0,
    },
    {
      key: "gas" as MetricKey,
      title: "Consumo de Gás",
      primary: primaryTotals?.gas ?? 0,
      comparison: comparisonTotals?.gas ?? 0,
      difference: historicalComparisonSummary?.gas?.difference ?? 0,
      percent: historicalComparisonSummary?.gas?.percentDifference ?? 0,
    },
    {
      key: "energy" as MetricKey,
      title: "Energia Estimada",
      primary: primaryTotals?.energy ?? 0,
      comparison: comparisonTotals?.energy ?? 0,
      difference: historicalComparisonSummary?.energy?.difference ?? 0,
      percent: historicalComparisonSummary?.energy?.percentDifference ?? 0,
    },
  ];

  const efficiencyIndicators = efficiencyData
    ? {
        efficiency: efficiencyData.efficiency,
        potentialSavings: {
          amount: efficiencyData.potentialSavings.amount,
          projectedCost: efficiencyData.potentialSavings.projectedCost,
          currentCost: efficiencyData.potentialSavings.currentCost,
        },
        trend: efficiencyData.trend,
      }
    : null;

  const primaryRangeDisplay =
    primaryRange?.from && primaryRange.to
      ? `${format(primaryRange.from, "dd/MM/yyyy")} — ${format(primaryRange.to, "dd/MM/yyyy")}`
      : "Selecione um período";

  const comparisonRangeDisplay =
    comparisonRange?.from && comparisonRange.to
      ? `${format(comparisonRange.from, "dd/MM/yyyy")} — ${format(comparisonRange.to, "dd/MM/yyyy")}`
      : "Selecione período comparativo";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground">Análise de Custos</h2>
        <p className="text-muted-foreground">
          Explore custos, consumos e métricas de eficiência em tempo real com filtros interativos.
        </p>
      </div>

      <Card className="border-2 border-primary/10 shadow-sm">
        <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-primary" />
              Configurações de Análise
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Ajuste períodos, dispositivos, métricas e modos de comparação para personalizar a visualização.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedDevices(devices.length > 0 ? [String(devices[0].id)] : []);
                setComparisonDevices([]);
                setPrimaryRange(getDefaultPrimaryRange());
                setComparisonRange(getDefaultComparisonRange(getDefaultPrimaryRange()));
                setComparisonMode("year_over_year");
                setGranularity("month");
                setActiveMetric("cost");
                setViewMode("aggregated");
                setChartType("line");
              }}
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Resetar filtros
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Dispositivos e métricas
              </h3>
              <div className="space-y-3 rounded-lg border bg-card px-3 py-3">
                {hasMultipleDevices ? (
                  <div className="flex flex-wrap gap-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="gap-2">
                          <SlidersHorizontal className="h-4 w-4" />
                          {devicesSelectedNames || "Selecionar dispositivos"}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-64">
                        <DropdownMenuLabel>Dispositivos monitorados</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {devices.map((device) => (
                          <DropdownMenuCheckboxItem
                            key={device.id}
                            checked={ensureSelectedDevices.includes(String(device.id))}
                            onCheckedChange={() => toggleDeviceSelection(String(device.id))}
                            className="capitalize"
                          >
                            {device.name ?? `Dispositivo ${device.id}`}
                          </DropdownMenuCheckboxItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    {comparisonMode === "custom_device" && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="gap-2">
                            <GitCompare className="h-4 w-4" />
                            {comparisonDevicesNames || "Dispositivos comparativos"}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-64">
                          <DropdownMenuLabel>Selecionar dispositivos para comparação</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          {devices.map((device) => (
                            <DropdownMenuCheckboxItem
                              key={device.id}
                              checked={comparisonDevices.includes(String(device.id))}
                              onCheckedChange={() => toggleComparisonDevice(String(device.id))}
                              className="capitalize"
                            >
                              {device.name ?? `Dispositivo ${device.id}`}
                            </DropdownMenuCheckboxItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                ) : (
                  <Badge variant="secondary" className="capitalize">
                    {devicesSelectedNames || "Dispositivo único"}
                  </Badge>
                )}

                <div className="space-y-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Métrica principal
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {metricOptions.map((option) => (
                      <Button
                        key={option.value}
                        variant={option.value === activeMetric ? "default" : "outline"}
                        size="sm"
                        className={option.value === activeMetric ? "shadow-sm" : ""}
                        onClick={() => setActiveMetric(option.value)}
                      >
                        {option.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <ToggleGroup
                    type="single"
                    value={chartType}
                    onValueChange={(value: "line" | "bar") => value && setChartType(value)}
                    className="flex"
                  >
                    <ToggleGroupItem
                      value="line"
                      className="px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                    >
                      <LineIcon className="h-4 w-4 mr-1" />
                      Linha
                    </ToggleGroupItem>
                    <ToggleGroupItem
                      value="bar"
                      className="px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                    >
                      <BarIcon className="h-4 w-4 mr-1" />
                      Barras
                    </ToggleGroupItem>
                  </ToggleGroup>

                  {hasMultipleDevices && (
                    <ToggleGroup
                      type="single"
                      value={viewMode}
                      onValueChange={(value: "aggregated" | "devices") => value && setViewMode(value)}
                    >
                      <ToggleGroupItem
                        value="aggregated"
                        className="px-3 data-[state=on]:bg-muted"
                      >
                        Total
                      </ToggleGroupItem>
                      <ToggleGroupItem
                        value="devices"
                        className="px-3 data-[state=on]:bg-muted"
                      >
                        <Layers className="h-4 w-4 mr-1" />
                        Dispositivo
                      </ToggleGroupItem>
                    </ToggleGroup>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Janela temporal
              </h3>
              <div className="flex flex-wrap gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="justify-start gap-2 min-w-[220px]">
                      <CalendarRange className="h-4 w-4" />
                      {primaryRangeDisplay}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-4 space-y-4" align="start">
                    <Calendar
                      mode="range"
                      defaultMonth={primaryRange?.from}
                      selected={primaryRange}
                      onSelect={(range) => range && setPrimaryRange(range)}
                      locale={ptBR}
                      numberOfMonths={2}
                    />
                    <div className="flex flex-wrap gap-2">
                      {[3, 6, 12].map((months) => (
                        <Button
                          key={months}
                          variant="outline"
                          size="sm"
                          onClick={() => applyQuickRange(months)}
                        >
                          Últimos {months} meses
                        </Button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Granularidade
                  </span>
                  <ToggleGroup
                    type="single"
                    value={granularity}
                    onValueChange={(value: Granularity) => value && setGranularity(value)}
                  >
                    {granularityOptions.map((option) => (
                      <ToggleGroupItem
                        key={option.value}
                        value={option.value}
                        className="px-3 py-1 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                      >
                        {option.label}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Comparação temporal
                </span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="w-full justify-between">
                      {comparisonOffsets.length === 0 ? "Sem comparação" : `${comparisonOffsets.map((y) => `${y} ano(s)`).join(", ")}`}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-64">
                    <DropdownMenuLabel>Selecionar períodos</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuCheckboxItem
                      checked={comparisonOffsets.length === 0}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setComparisonOffsets([]);
                          setComparisonMode("none");
                        }
                      }}
                    >
                      Sem comparação
                    </DropdownMenuCheckboxItem>
                    {[1,2,3,4,5].map((y) => (
                      <DropdownMenuCheckboxItem
                        key={`y-${y}`}
                        checked={comparisonOffsets.includes(y)}
                        onCheckedChange={(checked) => {
                          setComparisonMode("none");
                          setComparisonOffsets((prev) => {
                            if (checked) {
                              const next = Array.from(new Set([...prev, y])).sort((a,b)=>a-b);
                              return next;
                            }
                            return prev.filter((v) => v !== y);
                          });
                        }}
                        className="capitalize"
                      >
                        {y === 1 ? "Ano anterior" : y === 2 ? "Dois anos atrás" : `${y} anos atrás`}
                      </DropdownMenuCheckboxItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuCheckboxItem
                      checked={comparisonOffsets.length >= 5}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setComparisonMode("none");
                          setComparisonOffsets([1,2,3,4,5]);
                        } else {
                          setComparisonOffsets([]);
                        }
                      }}
                    >
                      Todos juntos
                    </DropdownMenuCheckboxItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary">
              {ensureSelectedDevices.length} dispositivo(s) selecionado(s)
            </Badge>
            <Badge variant="outline">
              Comparação: {comparisonModeOptions.find((opt) => opt.value === comparisonMode)?.label}
            </Badge>
            <Badge variant="outline">Granularidade: {granularityOptions.find((g) => g.value === granularity)?.label}</Badge>
            <Badge variant="outline">
              Métrica principal: {METRIC_LABELS[activeMetric]}
            </Badge>
            {currentPeriodLabel && (
              <Badge variant="outline" className="capitalize">
                Período atual: {currentPeriodLabel}
              </Badge>
            )}
            {comparisonReferenceLabel && (
              <Badge variant="outline" className="capitalize">
                Comparativo: {comparisonReferenceLabel}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="temporal" className="space-y-4">
        <TabsList>
          <TabsTrigger value="temporal">Evolução Temporal</TabsTrigger>
          <TabsTrigger value="comparative">Comparativos</TabsTrigger>
          <TabsTrigger value="breakdown">Breakdown de Consumo</TabsTrigger>
          <TabsTrigger value="efficiency">Eficiência & ROI</TabsTrigger>
        </TabsList>

        <TabsContent value="temporal" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>
                Evolução de {METRIC_LABELS[activeMetric]} ({granularityOptions.find((g) => g.value === granularity)?.label})
              </CardTitle>
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                {currentPeriodLabel && (
                  <span>
                    Período atual: <span className="capitalize">{currentPeriodLabel}</span>
                  </span>
                )}
                {comparisonReferenceLabel && (
                  <span>
                    Comparativo: <span className="capitalize">{comparisonReferenceLabel}</span>
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {historicalLoading ? (
                <Skeleton className="h-80" />
              ) : chartData.length === 0 ? (
                <div className="h-80 flex items-center justify-center text-muted-foreground">
                  Nenhum dado disponível para os filtros selecionados.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={360}>
                  {chartType === "line" ? (
                    <RechartsLineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis
                        dataKey="label"
                        className="text-xs"
                        tick={{ fill: "currentColor" }}
                      />
                      <YAxis
                        className="text-xs"
                        tick={{ fill: "currentColor" }}
                        tickFormatter={(value) => chartMetricFormatter(value as number)}
                      />
                      <Tooltip
                        formatter={(value: number, name: string) =>
                          name === "comparison"
                            ? [chartMetricFormatter(value), "Comparativo"]
                            : [chartMetricFormatter(value), name === "value" ? "Atual" : name]
                        }
                      />
                      <Legend />
                      {viewMode === "aggregated" ? (
                        <>
                          <Line
                            type="monotone"
                            dataKey="value"
                            stroke={CHART_COLORS[0]}
                            strokeWidth={2}
                            dot={{ r: 3 }}
                            name="Atual"
                            animationDuration={1500}
                            animationEasing="ease-in-out"
                          />
                          {Object.keys(chartData[0] || {})
                            .filter((k) => k.startsWith("comparison_"))
                            .map((k, idx) => (
                              <Line
                                key={k}
                                type="monotone"
                                dataKey={k}
                                stroke={CHART_COLORS[(idx + 1) % CHART_COLORS.length]}
                                strokeWidth={2}
                                strokeDasharray="5 5"
                                dot={false}
                                name={k.replace("comparison_", "Comparativo ").replace("y", " ano(s)")}
                                animationDuration={1500}
                                animationEasing="ease-in-out"
                              />
                            ))}
                        </>
                      ) : (
                        <>
                          {Object.keys(chartData[0])
                            .filter((key) => key !== "label" && key !== "comparison")
                            .map((deviceName, index) => (
                              <Line
                                key={deviceName}
                                type="monotone"
                                dataKey={deviceName}
                                stroke={CHART_COLORS[index % CHART_COLORS.length]}
                                strokeWidth={2}
                                dot={false}
                                name={deviceName}
                                animationDuration={1500}
                                animationEasing="ease-in-out"
                              />
                            ))}
                        </>
                      )}
                    </RechartsLineChart>
                  ) : (
                    <RechartsBarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="label" className="text-xs" tick={{ fill: "currentColor" }} />
                      <YAxis
                        className="text-xs"
                        tick={{ fill: "currentColor" }}
                        tickFormatter={(value) => chartMetricFormatter(value as number)}
                      />
                      <Tooltip
                        formatter={(value: number, name: string) =>
                          name === "comparison"
                            ? [chartMetricFormatter(value), "Comparativo"]
                            : [chartMetricFormatter(value), name === "value" ? "Atual" : name]
                        }
                      />
                      <Legend />
                      {viewMode === "aggregated" ? (
                        <>
                          <Bar dataKey="value" name="Atual" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
                          {Object.keys(chartData[0] || {})
                            .filter((k) => k.startsWith("comparison_"))
                            .map((k, idx) => (
                              <Bar
                                key={k}
                                dataKey={k}
                                name={k.replace("comparison_", "Comparativo ").replace("y", " ano(s)")}
                                fill={CHART_COLORS[(idx + 1) % CHART_COLORS.length]}
                                radius={[4, 4, 0, 0]}
                              />
                            ))}
                        </>
                      ) : (
                        <>
                          {Object.keys(chartData[0])
                            .filter((key) => key !== "label" && key !== "comparison")
                            .map((deviceName, index) => (
                              <Bar
                                key={deviceName}
                                dataKey={deviceName}
                                name={deviceName}
                                fill={CHART_COLORS[index % CHART_COLORS.length]}
                                radius={[4, 4, 0, 0]}
                              />
                            ))}
                        </>
                      )}
                    </RechartsBarChart>
                  )}
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {metricSummaryCards.map((metric) => (
              <Card key={metric.key}>
                <CardContent className="pt-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">{metric.title}</span>
                    <Badge variant="outline">{METRIC_LABELS[metric.key]}</Badge>
                  </div>
                  <p className="text-2xl font-bold">
                    {metric.key === "cost"
                      ? formatCurrency(metric.primary)
                      : formatNumber(metric.primary, metric.key === "gas" ? 3 : 2)}
                  </p>
                  {historicalComparisonSummary && (
                    <div className="rounded-lg border bg-muted/20 p-3 space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">
                        Comparativo
                        {comparisonReferenceLabel ? (
                          <span className="capitalize"> ({comparisonReferenceLabel})</span>
                        ) : null}
                      </p>
                      <div className="flex items-center justify-between text-sm">
                        <span>
                          {metric.key === "cost"
                            ? formatCurrency(metric.comparison)
                            : formatNumber(metric.comparison, metric.key === "gas" ? 3 : 2)}
                        </span>
                        <span
                          className={metric.difference >= 0 ? "text-red-600 font-semibold" : "text-green-600 font-semibold"}
                        >
                          {metric.difference >= 0 ? "+" : ""}
                          {metric.key === "cost"
                            ? formatCurrency(metric.difference)
                            : formatNumber(metric.difference, metric.key === "gas" ? 3 : 2)}
                          {" ("}
                          {metric.percent >= 0 ? "+" : ""}
                          {metric.percent.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="comparative" className="space-y-4">
          {historicalComparisonSummary ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {metricSummaryCards.map((metric) => (
                <Card key={`comparison-${metric.key}`} className="border border-dashed">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center justify-between">
                      {metric.title}
                      <Badge variant="outline">{METRIC_LABELS[metric.key]}</Badge>
                    </CardTitle>
                    {comparisonReferenceLabel && (
                      <p className="text-xs text-muted-foreground capitalize">
                        Comparativo: {comparisonReferenceLabel}
                      </p>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Atual</span>
                      <span>
                        {metric.key === "cost"
                          ? formatCurrency(metric.primary)
                          : formatNumber(metric.primary, metric.key === "gas" ? 3 : 2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Comparativo</span>
                      <span>
                        {metric.key === "cost"
                          ? formatCurrency(metric.comparison)
                          : formatNumber(metric.comparison, metric.key === "gas" ? 3 : 2)}
                      </span>
                    </div>
                    <div className="rounded-lg bg-muted/20 px-3 py-2 text-sm">
                      <p
                        className={
                          metric.difference >= 0 ? "text-red-600 font-semibold" : "text-green-600 font-semibold"
                        }
                      >
                        {metric.difference >= 0 ? "Aumento" : "Redução"} de{" "}
                        {metric.key === "cost"
                          ? formatCurrency(Math.abs(metric.difference))
                          : formatNumber(Math.abs(metric.difference), metric.key === "gas" ? 3 : 2)}{" "}
                        ({metric.percent >= 0 ? "+" : ""}
                        {metric.percent.toFixed(1)}%)
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Nenhum comparativo disponível para os filtros selecionados. Ajuste o modo de comparação
                ou período para visualizar diferenças.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        <TabsContent value="breakdown" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Breakdown temporal - {METRIC_LABELS[activeMetric]}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                    Por período do dia
                  </h4>
                  {breakdownLoading ? (
                    <Skeleton className="h-64" />
                  ) : periodChartData.length === 0 ? (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">
                      Nenhum dado disponível
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <RechartsBarChart data={periodChartData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="label" className="text-xs" tick={{ fill: "currentColor" }} />
                        <YAxis
                          className="text-xs"
                          tick={{ fill: "currentColor" }}
                          tickFormatter={(value) => breakdownFormatter(value as number)}
                        />
                        <Tooltip
                          formatter={(value: number, name: string) =>
                            name === "comparison"
                              ? [breakdownFormatter(value), "Comparativo"]
                              : [breakdownFormatter(value), "Atual"]
                          }
                        />
                        <Legend />
                        <Bar dataKey="primary" name="Atual" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
                        {periodChartData.some((item) => item.comparison !== undefined) && (
                          <Bar
                            dataKey="comparison"
                            name="Comparativo"
                            fill={CHART_COLORS[1]}
                            radius={[4, 4, 0, 0]}
                          />
                        )}
                      </RechartsBarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                    Por dia da semana
                  </h4>
                  {breakdownLoading ? (
                    <Skeleton className="h-64" />
                  ) : dayChartData.length === 0 ? (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">
                      Nenhum dado disponível
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <RechartsBarChart data={dayChartData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="label" className="text-xs" tick={{ fill: "currentColor" }} />
                        <YAxis
                          className="text-xs"
                          tick={{ fill: "currentColor" }}
                          tickFormatter={(value) => breakdownFormatter(value as number)}
                        />
                        <Tooltip
                          formatter={(value: number, name: string) =>
                            name === "comparison"
                              ? [breakdownFormatter(value), "Comparativo"]
                              : [breakdownFormatter(value), "Atual"]
                          }
                        />
                        <Legend />
                        <Bar dataKey="primary" name="Atual" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
                        {dayChartData.some((item) => item.comparison !== undefined) && (
                          <Bar
                            dataKey="comparison"
                            name="Comparativo"
                            fill={CHART_COLORS[1]}
                            radius={[4, 4, 0, 0]}
                          />
                        )}
                      </RechartsBarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                    Por hora do dia
                  </h4>
                  {breakdownLoading ? (
                    <Skeleton className="h-64" />
                  ) : hourChartData.length === 0 ? (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">
                      Nenhum dado disponível
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <RechartsLineChart data={hourChartData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="label" className="text-xs" tick={{ fill: "currentColor" }} />
                        <YAxis
                          className="text-xs"
                          tick={{ fill: "currentColor" }}
                          tickFormatter={(value) => breakdownFormatter(value as number)}
                        />
                        <Tooltip
                          formatter={(value: number, name: string) =>
                            name === "comparison"
                              ? [breakdownFormatter(value), "Comparativo"]
                              : [breakdownFormatter(value), "Atual"]
                          }
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="primary"
                          name="Atual"
                          stroke={CHART_COLORS[0]}
                          strokeWidth={2}
                          dot={false}
                        />
                        {hourChartData.some((item) => item.comparison !== undefined) && (
                          <Line
                            type="monotone"
                            dataKey="comparison"
                            name="Comparativo"
                            stroke={CHART_COLORS[1]}
                            strokeWidth={2}
                            strokeDasharray="5 5"
                            dot={false}
                          />
                        )}
                      </RechartsLineChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                    Por dispositivo
                  </h4>
                  {breakdownLoading ? (
                    <Skeleton className="h-64" />
                  ) : deviceChartData.length === 0 ? (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">
                      Nenhum dado disponível
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <RechartsBarChart data={deviceChartData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis
                          dataKey="label"
                          className="text-xs"
                          tick={{ fill: "currentColor" }}
                          angle={-20}
                          textAnchor="end"
                        />
                        <YAxis
                          className="text-xs"
                          tick={{ fill: "currentColor" }}
                          tickFormatter={(value) => breakdownFormatter(value as number)}
                        />
                        <Tooltip
                          formatter={(value: number, name: string) =>
                            name === "comparison"
                              ? [breakdownFormatter(value), "Comparativo"]
                              : [breakdownFormatter(value), "Atual"]
                          }
                        />
                        <Legend />
                        <Bar dataKey="primary" name="Atual" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
                        {deviceChartData.some((item) => item.comparison !== undefined) && (
                          <Bar
                            dataKey="comparison"
                            name="Comparativo"
                            fill={CHART_COLORS[1]}
                            radius={[4, 4, 0, 0]}
                          />
                        )}
                      </RechartsBarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="efficiency" className="space-y-6">
          {efficiencyLoading ? (
            <Skeleton className="h-64" />
          ) : efficiencyIndicators ? (
            <div className="space-y-6">
              <EfficiencyIndicators
                efficiency={efficiencyIndicators.efficiency}
                potentialSavings={efficiencyIndicators.potentialSavings}
                trend={efficiencyIndicators.trend}
              />

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarIcon className="h-5 w-5 text-primary" />
                    Detalhamento das Projeções
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-muted-foreground">Custo acumulado</span>
                      <DollarSign className="h-4 w-4 text-primary" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-foreground">
                      {formatCurrency(efficiencyData.primary.totals.cost ?? 0)}
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                      <CalendarDays className="h-3 w-3" />
                      <span>
                        {efficiencyData.primary.range.startDisplay} — {efficiencyData.primary.range.endDisplay}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-muted-foreground">Custo projetado (ritmo atual)</span>
                      <DollarSign className="h-4 w-4 text-primary" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-foreground">
                      {formatCurrency(efficiencyData.primary.projectedCostBasedOnCurrent ?? 0)}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {efficiencyData.primary.totalDays} dias avaliados
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-muted-foreground">Baseline histórico</span>
                      <BarIcon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-foreground">
                      {formatCurrency(efficiencyData.primary.projectedCostBasedOnAverage ?? 0)}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Baseado na média diária de R$ {formatNumber(efficiencyData.primary.baselineAverageDailyCost ?? 0, 2)}
                    </p>
                  </div>
                  {efficiencyData.comparison && (
                    <>
                      <div className="rounded-xl border border-border bg-card p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs uppercase tracking-wide text-muted-foreground">Período comparativo</span>
                          <CalendarDays className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <p className="mt-2 text-lg font-semibold text-foreground">
                          {formatCurrency(efficiencyData.comparison.totals.cost ?? 0)}
                        </p>
                        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                          <CalendarDays className="h-3 w-3" />
                          <span>
                            {efficiencyData.comparison.range.startDisplay} — {efficiencyData.comparison.range.endDisplay}
                          </span>
                        </div>
                      </div>
                      <div className="rounded-xl border border-border bg-card p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs uppercase tracking-wide text-muted-foreground">Eficiência comparativa</span>
                          <BarIcon className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <p className="mt-2 text-lg font-semibold text-foreground">
                          {formatNumber(efficiencyData.comparison.efficiency ?? 0, 2)} kWh/m³
                        </p>
                        <div className="mt-2">
                          <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${
                            (efficiencyData.efficiency.change ?? 0) < 0
                              ? "bg-success text-success-foreground"
                              : (efficiencyData.efficiency.change ?? 0) > 0
                              ? "bg-destructive text-destructive-foreground"
                              : "bg-muted text-foreground"
                          }`}>
                            Diferença de {formatNumber(efficiencyData.efficiency.change ?? 0, 1)}%
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Não foi possível calcular as métricas de eficiência para os filtros selecionados.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
