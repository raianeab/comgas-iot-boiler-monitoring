/**
 * Controller de Análise de Custos
 * 
 * Fornece dados históricos e análises de custos para o dashboard financeiro do síndico.
 * Inclui:
 * - Dados mensais dos últimos 6 meses
 * - Comparações período a período
 * - Breakdown de custos
 * - Métricas de eficiência
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError } from '../utils/errors';
import { getUserDeviceIdOrDefault } from '../utils/dbHelpers';

type Granularity = 'day' | 'week' | 'month';
type MetricKey = 'cost' | 'gas' | 'energy' | 'readings';

const ALLOWED_GRANULARITIES: Granularity[] = ['day', 'week', 'month'];
const DEFAULT_GAS_PRICE = 5.0;
const DEFAULT_MONTH_LOOKBACK = 6;

interface AggregatedRow {
  period: Date;
  device_id: number;
  total_gas_m3: string | number;
  total_energy_kwh: string | number;
  total_readings: string | number;
  gas_price_per_m3: string | number | null;
  total_cost: string | number;
}

interface DatasetPoint {
  periodStart: string;
  periodEnd: string;
  label: string;
  metrics: Partial<Record<MetricKey | 'gasPrice', number>>;
}

interface DatasetSummary {
  deviceId: number;
  deviceName?: string;
  gasPrice: number;
  data: DatasetPoint[];
  totals: Partial<Record<MetricKey, number>>;
  averages: Partial<Record<MetricKey, number>>;
}

interface Range {
  start: Date;
  end: Date;
}

type ComparisonMode = 'year_over_year' | 'previous_period' | 'custom_range' | 'custom_device' | 'none';

interface RawBreakdownRow {
  device_id: number;
  bucket_label: string;
  bucket_order: number;
  total_gas_m3: string | number;
  total_energy_kwh: string | number;
  total_cost: string | number;
  total_readings: string | number;
}

interface BreakdownBucketSummary {
  label: string;
  order: number;
  totals: {
    gas: number;
    cost: number;
    energy: number;
    readings: number;
  };
  devices: Array<{
    deviceId: number;
    deviceName?: string;
    gas: number;
    cost: number;
    energy: number;
    readings: number;
  }>;
}

function parseNumericList(value: string | string[] | undefined): number[] | null {
  if (!value) return null;
  const list = Array.isArray(value) ? value : value.split(',');

  const numbers = list
    .map((item) => parseInt(item.trim(), 10))
    .filter((num) => !Number.isNaN(num));

  return numbers.length > 0 ? numbers : null;
}

function parseMetrics(value: string | string[] | undefined): MetricKey[] {
  const allowed: MetricKey[] = ['cost', 'gas', 'energy', 'readings'];
  if (!value) {
    return ['cost', 'gas', 'energy'];
  }

  const raw = Array.isArray(value) ? value.join(',') : value;
  const tokens = raw
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter((token) => allowed.includes(token as MetricKey));

  const unique = Array.from(new Set(tokens)) as MetricKey[];
  return unique.length > 0 ? unique : ['cost', 'gas', 'energy'];
}

function parseGranularity(value: string | string[] | undefined): Granularity {
  if (!value) return 'month';
  const raw = Array.isArray(value) ? value[0] : value;
  const normalized = raw.trim().toLowerCase();
  return ALLOWED_GRANULARITIES.includes(normalized as Granularity) ? (normalized as Granularity) : 'month';
}

function parseDateParam(value: string | string[] | undefined): Date | null {
  if (!value) return null;
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function startOfDay(date: Date): Date {
  const clone = new Date(date);
  clone.setHours(0, 0, 0, 0);
  return clone;
}

function endOfDayExclusive(date: Date): Date {
  const clone = startOfDay(date);
  clone.setDate(clone.getDate() + 1);
  return clone;
}

function addMonths(date: Date, months: number): Date {
  const clone = new Date(date);
  clone.setMonth(clone.getMonth() + months);
  return clone;
}

function subtractYears(date: Date, years: number): Date {
  const clone = new Date(date);
  clone.setFullYear(clone.getFullYear() - years);
  return clone;
}

function getRangeDuration(range: Range): number {
  return range.end.getTime() - range.start.getTime();
}

function determinePrimaryRange(
  now: Date,
  startDateParam: string | string[] | undefined,
  endDateParam: string | string[] | undefined,
  monthsParam: string | string[] | undefined
): Range {
  const startFromParam = parseDateParam(startDateParam);
  const endFromParam = parseDateParam(endDateParam);

  if (startFromParam && endFromParam) {
    const start = startOfDay(startFromParam);
    const endExclusive = endOfDayExclusive(endFromParam);
    if (endExclusive.getTime() <= start.getTime()) {
      return determinePrimaryRange(now, undefined, undefined, monthsParam);
    }
    return { start, end: endExclusive };
  }

  const months = monthsParam ? parseInt(Array.isArray(monthsParam) ? monthsParam[0] : monthsParam, 10) : NaN;
  if (!Number.isNaN(months) && months > 0) {
    const start = startOfDay(addMonths(now, -months));
    start.setDate(1);
    return { start, end: endOfDayExclusive(now) };
  }

  const defaultStart = startOfDay(addMonths(now, -DEFAULT_MONTH_LOOKBACK));
  defaultStart.setDate(1);
  return { start: defaultStart, end: endOfDayExclusive(now) };
}

function determineComparisonMode(value: string | string[] | undefined): ComparisonMode {
  if (!value) return 'year_over_year';
  const raw = Array.isArray(value) ? value[0] : value;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'previous_period') return 'previous_period';
  if (normalized === 'custom_range') return 'custom_range';
  if (normalized === 'custom_device') return 'custom_device';
  if (normalized === 'none') return 'none';
  return 'year_over_year';
}

function determineComparisonRange(
  mode: ComparisonMode,
  primaryRange: Range,
  comparisonStartParam: string | string[] | undefined,
  comparisonEndParam: string | string[] | undefined
): Range | null {
  if (mode === 'none' || mode === 'custom_device') {
    return null;
  }

  if (mode === 'custom_range') {
    const start = parseDateParam(comparisonStartParam);
    const end = parseDateParam(comparisonEndParam);
    if (start && end) {
      const normalizedStart = startOfDay(start);
      const normalizedEndExclusive = endOfDayExclusive(end);
      if (normalizedEndExclusive.getTime() > normalizedStart.getTime()) {
        return { start: normalizedStart, end: normalizedEndExclusive };
      }
    }
    return null;
  }

  const duration = getRangeDuration(primaryRange);

  if (mode === 'previous_period') {
    const endExclusive = new Date(primaryRange.start);
    const start = new Date(endExclusive.getTime() - duration);
    return { start, end: endExclusive };
  }

  // Default: year over year
  const start = subtractYears(primaryRange.start, 1);
  const endExclusive = new Date(start.getTime() + duration);
  return { start, end: endExclusive };
}

function formatLabelForGranularity(start: Date, endExclusive: Date, granularity: Granularity): string {
  if (granularity === 'day') {
    return start.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
  }

  if (granularity === 'week') {
    const endInclusive = new Date(endExclusive.getTime() - 1);
    return `${start.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      timeZone: 'UTC',
    })} - ${endInclusive.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      timeZone: 'UTC',
    })}`;
  }

  // Month
  return start.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function computePeriodEndExclusive(start: Date, granularity: Granularity): Date {
  if (granularity === 'day') {
    return endOfDayExclusive(start);
  }
  if (granularity === 'week') {
    const clone = startOfDay(start);
    clone.setDate(clone.getDate() + 7);
    return clone;
  }
  // Month
  const clone = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  return clone;
}

async function fetchDeviceMetadata(deviceIds: number[]): Promise<Map<number, string>> {
  if (deviceIds.length === 0) {
    return new Map();
  }

  const { rows } = await pool.query(
    `SELECT id, name
     FROM devices
     WHERE id = ANY($1::int[])`,
    [deviceIds]
  );

  const map = new Map<number, string>();
  rows.forEach((row: any) => {
    map.set(row.id, row.name || `Dispositivo ${row.id}`);
  });

  // Garantir que todos os dispositivos tenham algum nome
  deviceIds.forEach((id) => {
    if (!map.has(id)) {
      map.set(id, `Dispositivo ${id}`);
    }
  });

  return map;
}

async function fetchAggregatedData(
  deviceIds: number[],
  range: Range,
  granularity: Granularity
): Promise<AggregatedRow[]> {
  if (deviceIds.length === 0) {
    return [];
  }

  const query = `
    SELECT 
      DATE_TRUNC('${granularity}', sr.time) AS period,
      sr.device_id,
      SUM(sr.gas_m3) AS total_gas_m3,
      SUM(sr.calculated_kwh) AS total_energy_kwh,
      COUNT(*) AS total_readings,
      COALESCE(pc.gas_price_per_m3, $4) AS gas_price_per_m3,
      SUM(sr.gas_m3 * COALESCE(pc.gas_price_per_m3, $4)) AS total_cost
    FROM sensor_readings sr
    LEFT JOIN LATERAL (
      SELECT gas_price_per_m3
      FROM price_config
      WHERE device_id = sr.device_id
        AND updated_at <= sr.time
      ORDER BY updated_at DESC NULLS LAST
      LIMIT 1
    ) pc ON TRUE
    WHERE sr.device_id = ANY($1::int[])
      AND sr.time >= $2::timestamptz
      AND sr.time < $3::timestamptz
    GROUP BY period, sr.device_id
    ORDER BY period ASC
  `;

  const { rows } = await pool.query(query, [
    deviceIds,
    range.start.toISOString(),
    range.end.toISOString(),
    DEFAULT_GAS_PRICE,
  ]);

  return rows as AggregatedRow[];
}

function formatDatasets(
  rows: AggregatedRow[],
  granularity: Granularity,
  metrics: MetricKey[],
  deviceNames: Map<number, string>
): DatasetSummary[] {
  const metricsSet = new Set<MetricKey>(metrics);
  const datasetMap = new Map<number, DatasetSummary>();

  rows.forEach((row) => {
    const deviceId = Number(row.device_id);
    if (!datasetMap.has(deviceId)) {
      datasetMap.set(deviceId, {
        deviceId,
        deviceName: deviceNames.get(deviceId),
        gasPrice: typeof row.gas_price_per_m3 === 'string'
          ? parseFloat(row.gas_price_per_m3)
          : (row.gas_price_per_m3 ?? DEFAULT_GAS_PRICE),
        data: [],
        totals: {},
        averages: {},
      });
    }

    const dataset = datasetMap.get(deviceId)!;
    const periodStart = new Date(row.period);
    const periodEndExclusive = computePeriodEndExclusive(periodStart, granularity);
    const label = formatLabelForGranularity(periodStart, periodEndExclusive, granularity);

    const costValue = typeof row.total_cost === 'string' ? parseFloat(row.total_cost) : row.total_cost || 0;
    const gasValue = typeof row.total_gas_m3 === 'string' ? parseFloat(row.total_gas_m3) : row.total_gas_m3 || 0;
    const energyValue = typeof row.total_energy_kwh === 'string' ? parseFloat(row.total_energy_kwh) : row.total_energy_kwh || 0;
    const readingsValue =
      typeof row.total_readings === 'string' ? parseInt(row.total_readings, 10) : row.total_readings || 0;

    const metricsPayload: Partial<Record<MetricKey | 'gasPrice', number>> = {
      gasPrice: dataset.gasPrice,
    };

    if (metricsSet.has('cost')) {
      metricsPayload.cost = costValue;
      dataset.totals.cost = (dataset.totals.cost || 0) + costValue;
    }

    if (metricsSet.has('gas')) {
      metricsPayload.gas = gasValue;
      dataset.totals.gas = (dataset.totals.gas || 0) + gasValue;
    }

    if (metricsSet.has('energy')) {
      metricsPayload.energy = energyValue;
      dataset.totals.energy = (dataset.totals.energy || 0) + energyValue;
    }

    if (metricsSet.has('readings')) {
      metricsPayload.readings = readingsValue;
      dataset.totals.readings = (dataset.totals.readings || 0) + readingsValue;
    }

    dataset.data.push({
      periodStart: periodStart.toISOString(),
      periodEnd: new Date(periodEndExclusive.getTime() - 1).toISOString(),
      label,
      metrics: metricsPayload,
    });
  });

  datasetMap.forEach((dataset) => {
    const points = dataset.data.length;
    if (points === 0) {
      return;
    }

    (Object.keys(dataset.totals) as MetricKey[]).forEach((metric) => {
      const total = dataset.totals[metric];
      if (typeof total === 'number') {
        dataset.averages[metric] = total / points;
      }
    });
  });

  return Array.from(datasetMap.values());
}

function sumMetricAcrossDatasets(datasets: DatasetSummary[], metric: MetricKey): number {
  return datasets.reduce((sum, dataset) => sum + (dataset.totals[metric] || 0), 0);
}

function buildMetricComparison(
  primaryDatasets: DatasetSummary[],
  comparisonDatasets: DatasetSummary[] | null,
  metrics: MetricKey[]
) {
  if (!comparisonDatasets) {
    return null;
  }

  const metricsSet = new Set<MetricKey>(metrics);

  const summary: Record<string, { current: number; previous: number; difference: number; percentDifference: number }> =
    {};

  metricsSet.forEach((metric) => {
    const currentTotal = sumMetricAcrossDatasets(primaryDatasets, metric);
    const previousTotal = sumMetricAcrossDatasets(comparisonDatasets, metric);
    const difference = currentTotal - previousTotal;
    const percentDifference = previousTotal > 0 ? (difference / previousTotal) * 100 : 0;

    summary[metric] = {
      current: currentTotal,
      previous: previousTotal,
      difference,
      percentDifference,
    };
  });

  return summary;
}

function aggregatePeriods(
  rows: AggregatedRow[]
): Map<string, { date: Date; cost: number; gas: number; energy: number; readings: number }> {
  const map = new Map<string, { date: Date; cost: number; gas: number; energy: number; readings: number }>();

  rows.forEach((row) => {
    const periodDate = new Date(row.period);
    const key = periodDate.toISOString();

    const existing = map.get(key) || {
      date: periodDate,
      cost: 0,
      gas: 0,
      energy: 0,
      readings: 0,
    };

    const costValue = typeof row.total_cost === 'string' ? parseFloat(row.total_cost) : row.total_cost || 0;
    const gasValue = typeof row.total_gas_m3 === 'string' ? parseFloat(row.total_gas_m3) : row.total_gas_m3 || 0;
    const energyValue =
      typeof row.total_energy_kwh === 'string' ? parseFloat(row.total_energy_kwh) : row.total_energy_kwh || 0;
    const readingsValue =
      typeof row.total_readings === 'string' ? parseInt(row.total_readings, 10) : row.total_readings || 0;

    existing.cost += costValue;
    existing.gas += gasValue;
    existing.energy += energyValue;
    existing.readings += readingsValue;

    map.set(key, existing);
  });

  return map;
}

function toDateOnly(date: Date): string {
  return date.toISOString().split('T')[0];
}

async function fetchBreakdownData(
  deviceIds: number[],
  range: Range
): Promise<{
  periodRows: RawBreakdownRow[];
  dayRows: RawBreakdownRow[];
  hourRows: RawBreakdownRow[];
  deviceRows: RawBreakdownRow[];
}> {
  if (deviceIds.length === 0) {
    return {
      periodRows: [],
      dayRows: [],
      hourRows: [],
      deviceRows: [],
    };
  }

  const params = [deviceIds, range.start.toISOString(), range.end.toISOString(), DEFAULT_GAS_PRICE];

  const periodQuery = `
    SELECT 
      sr.device_id,
      CASE 
        WHEN EXTRACT(HOUR FROM sr.time) BETWEEN 0 AND 5 THEN 'Madrugada (0-5h)'
        WHEN EXTRACT(HOUR FROM sr.time) BETWEEN 6 AND 11 THEN 'Manhã (6-11h)'
        WHEN EXTRACT(HOUR FROM sr.time) BETWEEN 12 AND 17 THEN 'Tarde (12-17h)'
        ELSE 'Noite (18-23h)'
      END AS bucket_label,
      CASE 
        WHEN EXTRACT(HOUR FROM sr.time) BETWEEN 0 AND 5 THEN 1
        WHEN EXTRACT(HOUR FROM sr.time) BETWEEN 6 AND 11 THEN 2
        WHEN EXTRACT(HOUR FROM sr.time) BETWEEN 12 AND 17 THEN 3
        ELSE 4
      END AS bucket_order,
      SUM(sr.gas_m3) AS total_gas_m3,
      SUM(sr.calculated_kwh) AS total_energy_kwh,
      COUNT(*) AS total_readings,
      SUM(sr.gas_m3 * COALESCE(pc.gas_price_per_m3, $4)) AS total_cost
    FROM sensor_readings sr
    LEFT JOIN LATERAL (
      SELECT gas_price_per_m3
      FROM price_config
      WHERE device_id = sr.device_id
        AND updated_at <= sr.time
      ORDER BY updated_at DESC NULLS LAST
      LIMIT 1
    ) pc ON TRUE
    WHERE sr.device_id = ANY($1::int[])
      AND sr.time >= $2::timestamptz
      AND sr.time < $3::timestamptz
    GROUP BY sr.device_id, bucket_label, bucket_order
    ORDER BY bucket_order;
  `;

  const dayOfWeekQuery = `
    SELECT 
      sr.device_id,
      CASE EXTRACT(DOW FROM sr.time)::int
        WHEN 0 THEN 'Domingo'
        WHEN 1 THEN 'Segunda'
        WHEN 2 THEN 'Terça'
        WHEN 3 THEN 'Quarta'
        WHEN 4 THEN 'Quinta'
        WHEN 5 THEN 'Sexta'
        ELSE 'Sábado'
      END AS bucket_label,
      EXTRACT(DOW FROM sr.time)::int AS bucket_order,
      SUM(sr.gas_m3) AS total_gas_m3,
      SUM(sr.calculated_kwh) AS total_energy_kwh,
      COUNT(*) AS total_readings,
      SUM(sr.gas_m3 * COALESCE(pc.gas_price_per_m3, $4)) AS total_cost
    FROM sensor_readings sr
    LEFT JOIN LATERAL (
      SELECT gas_price_per_m3
      FROM price_config
      WHERE device_id = sr.device_id
        AND updated_at <= sr.time
      ORDER BY updated_at DESC NULLS LAST
      LIMIT 1
    ) pc ON TRUE
    WHERE sr.device_id = ANY($1::int[])
      AND sr.time >= $2::timestamptz
      AND sr.time < $3::timestamptz
    GROUP BY sr.device_id, bucket_label, bucket_order
    ORDER BY bucket_order;
  `;

  const hourQuery = `
    SELECT
      sr.device_id,
      TO_CHAR(sr.time, 'HH24"h"') AS bucket_label,
      EXTRACT(HOUR FROM sr.time)::int AS bucket_order,
      SUM(sr.gas_m3) AS total_gas_m3,
      SUM(sr.calculated_kwh) AS total_energy_kwh,
      COUNT(*) AS total_readings,
      SUM(sr.gas_m3 * COALESCE(pc.gas_price_per_m3, $4)) AS total_cost
    FROM sensor_readings sr
    LEFT JOIN LATERAL (
      SELECT gas_price_per_m3
      FROM price_config
      WHERE device_id = sr.device_id
        AND updated_at <= sr.time
      ORDER BY updated_at DESC NULLS LAST
      LIMIT 1
    ) pc ON TRUE
    WHERE sr.device_id = ANY($1::int[])
      AND sr.time >= $2::timestamptz
      AND sr.time < $3::timestamptz
    GROUP BY sr.device_id, bucket_label, bucket_order
    ORDER BY bucket_order;
  `;

  const deviceQuery = `
    SELECT
      sr.device_id,
      COALESCE(d.name, 'Dispositivo ' || sr.device_id) AS bucket_label,
      sr.device_id AS bucket_order,
      SUM(sr.gas_m3) AS total_gas_m3,
      SUM(sr.calculated_kwh) AS total_energy_kwh,
      COUNT(*) AS total_readings,
      SUM(sr.gas_m3 * COALESCE(pc.gas_price_per_m3, $4)) AS total_cost
    FROM sensor_readings sr
    LEFT JOIN LATERAL (
      SELECT gas_price_per_m3
      FROM price_config
      WHERE device_id = sr.device_id
        AND updated_at <= sr.time
      ORDER BY updated_at DESC NULLS LAST
      LIMIT 1
    ) pc ON TRUE
    LEFT JOIN devices d ON d.id = sr.device_id
    WHERE sr.device_id = ANY($1::int[])
      AND sr.time >= $2::timestamptz
      AND sr.time < $3::timestamptz
    GROUP BY sr.device_id, bucket_label
    ORDER BY bucket_order;
  `;

  const [periodResult, dayResult, hourResult, deviceResult] = await Promise.all([
    pool.query(periodQuery, params),
    pool.query(dayOfWeekQuery, params),
    pool.query(hourQuery, params),
    pool.query(deviceQuery, params),
  ]);

  return {
    periodRows: periodResult.rows as RawBreakdownRow[],
    dayRows: dayResult.rows as RawBreakdownRow[],
    hourRows: hourResult.rows as RawBreakdownRow[],
    deviceRows: deviceResult.rows as RawBreakdownRow[],
  };
}

function transformBreakdown(rows: RawBreakdownRow[], deviceNames: Map<number, string>): BreakdownBucketSummary[] {
  const buckets = new Map<string, BreakdownBucketSummary>();

  rows.forEach((row) => {
    const label = row.bucket_label;
    const order =
      typeof row.bucket_order === 'string' ? parseInt(row.bucket_order, 10) : Number(row.bucket_order) || 0;
    const deviceId = Number(row.device_id);
    const gas = typeof row.total_gas_m3 === 'string' ? parseFloat(row.total_gas_m3) : row.total_gas_m3 || 0;
    const energy =
      typeof row.total_energy_kwh === 'string' ? parseFloat(row.total_energy_kwh) : row.total_energy_kwh || 0;
    const cost = typeof row.total_cost === 'string' ? parseFloat(row.total_cost) : row.total_cost || 0;
    const readings =
      typeof row.total_readings === 'string' ? parseInt(row.total_readings, 10) : row.total_readings || 0;

    if (!buckets.has(label)) {
      buckets.set(label, {
        label,
        order,
        totals: { gas: 0, cost: 0, energy: 0, readings: 0 },
        devices: [],
      });
    }

    const bucket = buckets.get(label)!;
    bucket.order = order;
    bucket.totals.gas += gas;
    bucket.totals.cost += cost;
    bucket.totals.energy += energy;
    bucket.totals.readings += readings;
    bucket.devices.push({
      deviceId,
      deviceName: deviceNames.get(deviceId),
      gas,
      cost,
      energy,
      readings,
    });
  });

  buckets.forEach((bucket) => {
    bucket.devices.sort((a, b) => a.deviceId - b.deviceId);
  });

  return Array.from(buckets.values()).sort((a, b) => {
    if (a.order === b.order) {
      return a.label.localeCompare(b.label, 'pt-BR');
    }
    return a.order - b.order;
  });
}

interface EfficiencyRangeMetrics {
  totals: {
    gas: number;
    energy: number;
    cost: number;
    readings: number;
  };
  efficiency: number;
  daysWithData: number;
  totalDays: number;
  averageDailyCostCurrent: number;
  projectedCostBasedOnCurrent: number;
  projectedCostBasedOnAverage: number;
  baselineAverageDailyCost: number;
  gasPriceWeighted: number;
  range: Range;
}

async function computeEfficiencyMetricsForRange(deviceIds: number[], range: Range): Promise<EfficiencyRangeMetrics> {
  if (deviceIds.length === 0) {
    return {
      totals: { gas: 0, energy: 0, cost: 0, readings: 0 },
      efficiency: 0,
      daysWithData: 0,
      totalDays: 1,
      averageDailyCostCurrent: 0,
      projectedCostBasedOnCurrent: 0,
      projectedCostBasedOnAverage: 0,
      baselineAverageDailyCost: 0,
      gasPriceWeighted: DEFAULT_GAS_PRICE,
      range,
    };
  }

  const aggregateQuery = `
    SELECT 
      SUM(sr.gas_m3) AS total_gas_m3,
      SUM(sr.calculated_kwh) AS total_energy_kwh,
      COUNT(*) AS total_readings,
      SUM(sr.gas_m3 * COALESCE(pc.gas_price_per_m3, $4)) AS total_cost
    FROM sensor_readings sr
    LEFT JOIN price_config pc ON pc.device_id = sr.device_id
    WHERE sr.device_id = ANY($1::int[])
      AND sr.time >= $2::timestamptz
      AND sr.time < $3::timestamptz
  `;

  const dailyStatsQuery = `
    SELECT 
      sr.time::date AS date,
      SUM(sr.gas_m3) AS total_gas_m3,
      SUM(sr.gas_m3 * COALESCE(pc.gas_price_per_m3, $4)) AS total_cost
    FROM sensor_readings sr
    LEFT JOIN price_config pc ON pc.device_id = sr.device_id
    WHERE sr.device_id = ANY($1::int[])
      AND sr.time >= $2::timestamptz
      AND sr.time < $3::timestamptz
    GROUP BY sr.time::date
    ORDER BY sr.time::date ASC
  `;

  const baselineEnd = new Date(range.start);
  const baselineStart = new Date(range.start);
  baselineStart.setDate(baselineStart.getDate() - 90);

  const baselineAvgQuery = `
    SELECT AVG(daily_cost) AS avg_daily_cost
    FROM (
      SELECT 
        sr.time::date AS date,
        SUM(sr.gas_m3 * COALESCE(pc.gas_price_per_m3, $4)) AS daily_cost
      FROM sensor_readings sr
      LEFT JOIN price_config pc ON pc.device_id = sr.device_id
      WHERE sr.device_id = ANY($1::int[])
        AND sr.time >= $2::timestamptz
        AND sr.time < $3::timestamptz
      GROUP BY sr.time::date
    ) daily_costs
  `;

  const [aggregateResult, dailyStatsResult, baselineResult] = await Promise.all([
    pool.query(aggregateQuery, [
      deviceIds,
      range.start.toISOString(),
      range.end.toISOString(),
      DEFAULT_GAS_PRICE,
    ]),
    pool.query(dailyStatsQuery, [
      deviceIds,
      range.start.toISOString(),
      range.end.toISOString(),
      DEFAULT_GAS_PRICE,
    ]),
    pool.query(baselineAvgQuery, [
      deviceIds,
      baselineStart.toISOString(),
      baselineEnd.toISOString(),
      DEFAULT_GAS_PRICE,
    ]),
  ]);

  const aggregateRow = aggregateResult.rows[0] || {
    total_gas_m3: 0,
    total_energy_kwh: 0,
    total_readings: 0,
    total_cost: 0,
  };

  const totalGas =
    typeof aggregateRow.total_gas_m3 === 'string' ? parseFloat(aggregateRow.total_gas_m3) : aggregateRow.total_gas_m3 || 0;
  const totalEnergy =
    typeof aggregateRow.total_energy_kwh === 'string'
      ? parseFloat(aggregateRow.total_energy_kwh)
      : aggregateRow.total_energy_kwh || 0;
  const totalReadings =
    typeof aggregateRow.total_readings === 'string'
      ? parseInt(aggregateRow.total_readings, 10)
      : aggregateRow.total_readings || 0;
  const totalCost =
    typeof aggregateRow.total_cost === 'string' ? parseFloat(aggregateRow.total_cost) : aggregateRow.total_cost || 0;

  const daysWithData = dailyStatsResult.rows.length;
  const millisDiff = range.end.getTime() - range.start.getTime();
  const totalDays = Math.max(1, Math.round(millisDiff / (24 * 60 * 60 * 1000)));
  const averageDailyCostCurrent =
    daysWithData > 0 ? totalCost / daysWithData : totalDays > 0 ? totalCost / totalDays : 0;
  const projectedCostBasedOnCurrent = averageDailyCostCurrent * totalDays;

  const baselineAverageDailyCostRaw = baselineResult.rows[0]?.avg_daily_cost;
  const baselineAverageDailyCost =
    baselineAverageDailyCostRaw !== null && baselineAverageDailyCostRaw !== undefined
      ? parseFloat(baselineAverageDailyCostRaw)
      : averageDailyCostCurrent;
  const projectedCostBasedOnAverage = baselineAverageDailyCost * totalDays;

  const efficiency = totalGas > 0 ? totalEnergy / totalGas : 0;
  const gasPriceWeighted = totalGas > 0 ? totalCost / totalGas : DEFAULT_GAS_PRICE;

  return {
    totals: { gas: totalGas, energy: totalEnergy, cost: totalCost, readings: totalReadings },
    efficiency,
    daysWithData,
    totalDays,
    averageDailyCostCurrent,
    projectedCostBasedOnCurrent,
    projectedCostBasedOnAverage,
    baselineAverageDailyCost,
    gasPriceWeighted,
    range,
  };
}


/**
 * Obtém dados históricos de custos (últimos 6 meses)
 * 
 * Retorna custos mensais agregados para análise de tendências e comparações.
 */
export const getHistoricalCosts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;
  
  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  const defaultDeviceId = await getUserDeviceIdOrDefault(user.userId);

  const parsedDeviceIds = parseNumericList(req.query.deviceId as string | string[] | undefined) ?? [];
  if (parsedDeviceIds.length === 0) {
    parsedDeviceIds.push(defaultDeviceId);
  }

  const primaryDeviceIds = Array.from(new Set(parsedDeviceIds));
  const comparisonDeviceIdsRaw = parseNumericList(req.query.comparisonDeviceId as string | string[] | undefined);
  const comparisonDeviceIds = comparisonDeviceIdsRaw && comparisonDeviceIdsRaw.length > 0
    ? Array.from(new Set(comparisonDeviceIdsRaw))
    : null;

  const metrics = parseMetrics(req.query.metrics as string | string[] | undefined);
  if (!metrics.includes('cost')) {
    metrics.unshift('cost');
  }

  const granularity = parseGranularity(req.query.granularity as string | string[] | undefined);

  const now = new Date();
  const primaryRange = determinePrimaryRange(
    now,
    req.query.startDate as string | string[] | undefined,
    req.query.endDate as string | string[] | undefined,
    req.query.months as string | string[] | undefined
  );

  const comparisonModeParam = determineComparisonMode(req.query.comparisonMode as string | string[] | undefined);
  let comparisonRange = determineComparisonRange(
    comparisonModeParam,
    primaryRange,
    req.query.comparisonStart as string | string[] | undefined,
    req.query.comparisonEnd as string | string[] | undefined
  );

  let effectiveComparisonMode: ComparisonMode = comparisonModeParam;
  const effectiveComparisonDeviceIds = comparisonDeviceIds && comparisonDeviceIds.length > 0 ? comparisonDeviceIds : null;

  if (!comparisonRange && effectiveComparisonDeviceIds) {
    // Comparação entre dispositivos no mesmo período
    comparisonRange = {
      start: new Date(primaryRange.start),
      end: new Date(primaryRange.end),
    };
    effectiveComparisonMode = 'custom_device';
  }

  if (comparisonModeParam === 'custom_range' && !comparisonRange) {
    effectiveComparisonMode = 'none';
  }

  const devicesToFetch = new Set<number>(primaryDeviceIds);
  if (effectiveComparisonDeviceIds) {
    effectiveComparisonDeviceIds.forEach((id) => devicesToFetch.add(id));
  }

  const deviceNames = await fetchDeviceMetadata(Array.from(devicesToFetch));

  const primaryRows = await fetchAggregatedData(primaryDeviceIds, primaryRange, granularity);
  const primaryDatasets = formatDatasets(primaryRows, granularity, metrics, deviceNames);
  const aggregatedPrimary = aggregatePeriods(primaryRows);
  const aggregatedPrimarySorted = Array.from(aggregatedPrimary.values()).sort(
    (a, b) => a.date.getTime() - b.date.getTime()
  );

  let comparisonDatasets: DatasetSummary[] | null = null;
  let comparisonRows: AggregatedRow[] = [];

  if (comparisonRange) {
    const comparisonDevices = effectiveComparisonDeviceIds ?? primaryDeviceIds;
    comparisonRows = await fetchAggregatedData(comparisonDevices, comparisonRange, granularity);
    if (comparisonRows.length > 0) {
      comparisonDatasets = formatDatasets(comparisonRows, granularity, metrics, deviceNames);
    } else {
      comparisonDatasets = [];
    }
  }

  const metricComparison =
    comparisonDatasets && comparisonDatasets.length > 0
      ? buildMetricComparison(primaryDatasets, comparisonDatasets, metrics)
      : null;

  const primaryTotals: Record<MetricKey, number> = {
    cost: sumMetricAcrossDatasets(primaryDatasets, 'cost'),
    gas: sumMetricAcrossDatasets(primaryDatasets, 'gas'),
    energy: sumMetricAcrossDatasets(primaryDatasets, 'energy'),
    readings: sumMetricAcrossDatasets(primaryDatasets, 'readings'),
  };

  const comparisonTotals: Record<MetricKey, number> = {
    cost: comparisonDatasets ? sumMetricAcrossDatasets(comparisonDatasets, 'cost') : 0,
    gas: comparisonDatasets ? sumMetricAcrossDatasets(comparisonDatasets, 'gas') : 0,
    energy: comparisonDatasets ? sumMetricAcrossDatasets(comparisonDatasets, 'energy') : 0,
    readings: comparisonDatasets ? sumMetricAcrossDatasets(comparisonDatasets, 'readings') : 0,
  };

  const totalPeriods = primaryDatasets.reduce((sum, dataset) => sum + dataset.data.length, 0);
  const averageCost = totalPeriods > 0 ? primaryTotals.cost / totalPeriods : 0;
  const gasPrice = primaryDatasets[0]?.gasPrice ?? DEFAULT_GAS_PRICE;

  let comparisonPayload: {
    current: number;
    previous: number;
    difference: number;
    percentDifference: number;
    trend: 'up' | 'down' | 'stable';
    comparisonType: ComparisonMode;
  } | null = null;

  if (metricComparison?.cost) {
    const costSummary = metricComparison.cost;
    comparisonPayload = {
      current: costSummary.current,
      previous: costSummary.previous,
      difference: costSummary.difference,
      percentDifference: costSummary.percentDifference,
      trend: costSummary.difference > 0 ? 'up' : costSummary.difference < 0 ? 'down' : 'stable',
      comparisonType: effectiveComparisonMode,
    };
  }

  const monthlyData =
    granularity === 'month'
      ? aggregatedPrimarySorted.map((item) => ({
          month: item.date.getMonth() + 1,
          year: item.date.getFullYear(),
          monthName: item.date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
          gas: item.gas,
          energy: item.energy,
          cost: item.cost,
          readings: item.readings,
        }))
      : [];

  const primaryEndInclusive = new Date(primaryRange.end.getTime() - 1);
  const comparisonEndInclusive = comparisonRange ? new Date(comparisonRange.end.getTime() - 1) : null;

  res.status(200).json({
    monthlyData,
    comparison: comparisonPayload,
    averageCost,
    gasPrice,
    period: {
      start: toDateOnly(primaryRange.start),
      end: toDateOnly(primaryEndInclusive),
      periods: totalPeriods,
      granularity,
    },
    datasets: {
      metrics,
      granularity,
      primary: {
        range: {
          start: primaryRange.start.toISOString(),
          end: primaryEndInclusive.toISOString(),
          startDisplay: toDateOnly(primaryRange.start),
          endDisplay: toDateOnly(primaryEndInclusive),
        },
        deviceIds: primaryDeviceIds,
        totals: primaryTotals,
        series: primaryDatasets,
      },
      comparison: comparisonRange
        ? {
            mode: effectiveComparisonMode,
            range: {
              start: comparisonRange.start.toISOString(),
              end: comparisonEndInclusive ? comparisonEndInclusive.toISOString() : undefined,
              startDisplay: toDateOnly(comparisonRange.start),
              endDisplay: comparisonEndInclusive ? toDateOnly(comparisonEndInclusive) : undefined,
            },
            deviceIds: (effectiveComparisonDeviceIds ?? primaryDeviceIds),
            totals: comparisonTotals,
            series: comparisonDatasets ?? [],
            metricsComparison: metricComparison,
          }
        : null,
    },
    options: {
      metrics: ['cost', 'gas', 'energy', 'readings'],
      granularities: ALLOWED_GRANULARITIES,
      comparisonModes: ['year_over_year', 'previous_period', 'custom_range', 'custom_device', 'none'],
    },
  });
});

/**
 * Obtém breakdown de custos por período do dia e dia da semana
 * 
 * Útil para identificar padrões de consumo e oportunidades de economia.
 */
export const getCostBreakdown = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;
  
  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  const defaultDeviceId = await getUserDeviceIdOrDefault(user.userId);
  const parsedDeviceIds = parseNumericList(req.query.deviceId as string | string[] | undefined) ?? [];
  if (parsedDeviceIds.length === 0) {
    parsedDeviceIds.push(defaultDeviceId);
  }
  const primaryDeviceIds = Array.from(new Set(parsedDeviceIds));

  const comparisonDeviceIdsRaw = parseNumericList(req.query.comparisonDeviceId as string | string[] | undefined);
  const comparisonDeviceIds =
    comparisonDeviceIdsRaw && comparisonDeviceIdsRaw.length > 0 ? Array.from(new Set(comparisonDeviceIdsRaw)) : null;

  const periodParam = req.query.period as string | undefined;
  const startDateParam = req.query.startDate as string | string[] | undefined;
  const endDateParam = req.query.endDate as string | string[] | undefined;
  const comparisonStartParam = req.query.comparisonStart as string | string[] | undefined;
  const comparisonEndParam = req.query.comparisonEnd as string | string[] | undefined;

  const now = new Date();

  const startFromParam = parseDateParam(startDateParam);
  const endFromParam = parseDateParam(endDateParam);

  let primaryRange: Range;
  if (startFromParam && endFromParam) {
    const start = startOfDay(startFromParam);
    const end = endOfDayExclusive(endFromParam);
    primaryRange = { start, end };
  } else {
    const days = periodParam ? Math.max(1, parseInt(periodParam, 10) || 0) : 30;
    const end = endOfDayExclusive(now);
    const start = startOfDay(new Date(end));
    start.setDate(start.getDate() - (days - 1));
    primaryRange = { start, end };
  }

  const comparisonModeParam = determineComparisonMode(req.query.comparisonMode as string | string[] | undefined);
  let comparisonRange = determineComparisonRange(
    comparisonModeParam,
    primaryRange,
    comparisonStartParam,
    comparisonEndParam
  );
  let effectiveComparisonMode: ComparisonMode = comparisonModeParam;
  const effectiveComparisonDeviceIds = comparisonDeviceIds && comparisonDeviceIds.length > 0 ? comparisonDeviceIds : null;
  if (!comparisonRange && effectiveComparisonDeviceIds) {
    comparisonRange = {
      start: new Date(primaryRange.start),
      end: new Date(primaryRange.end),
    };
    effectiveComparisonMode = 'custom_device';
  }
  if (comparisonModeParam === 'custom_range' && !comparisonRange) {
    effectiveComparisonMode = 'none';
  }

  const devicesToFetch = new Set<number>(primaryDeviceIds);
  if (effectiveComparisonDeviceIds) {
    effectiveComparisonDeviceIds.forEach((id) => devicesToFetch.add(id));
  }
  const deviceNames = await fetchDeviceMetadata(Array.from(devicesToFetch));

  const primaryBreakdown = await fetchBreakdownData(primaryDeviceIds, primaryRange);
  const primaryPeriodSummaries = transformBreakdown(primaryBreakdown.periodRows, deviceNames);
  const primaryDaySummaries = transformBreakdown(primaryBreakdown.dayRows, deviceNames);
  const primaryHourSummaries = transformBreakdown(primaryBreakdown.hourRows, deviceNames);
  const primaryDeviceSummaries = transformBreakdown(primaryBreakdown.deviceRows, deviceNames);

  let comparisonPeriodSummaries: BreakdownBucketSummary[] | null = null;
  let comparisonDaySummaries: BreakdownBucketSummary[] | null = null;
  let comparisonHourSummaries: BreakdownBucketSummary[] | null = null;
  let comparisonDeviceSummaries: BreakdownBucketSummary[] | null = null;

  if (comparisonRange) {
    const comparisonDevices = effectiveComparisonDeviceIds ?? primaryDeviceIds;
    const comparisonBreakdown = await fetchBreakdownData(comparisonDevices, comparisonRange);
    comparisonPeriodSummaries = transformBreakdown(comparisonBreakdown.periodRows, deviceNames);
    comparisonDaySummaries = transformBreakdown(comparisonBreakdown.dayRows, deviceNames);
    comparisonHourSummaries = transformBreakdown(comparisonBreakdown.hourRows, deviceNames);
    comparisonDeviceSummaries = transformBreakdown(comparisonBreakdown.deviceRows, deviceNames);
  }

  const sumTotals = (summaries: BreakdownBucketSummary[]): Record<MetricKey, number> => {
    return summaries.reduce(
      (acc, summary) => {
        acc.cost += summary.totals.cost;
        acc.gas += summary.totals.gas;
        acc.energy += summary.totals.energy;
        acc.readings += summary.totals.readings;
        return acc;
      },
      { cost: 0, gas: 0, energy: 0, readings: 0 }
    );
  };

  const primaryTotals = sumTotals(primaryDeviceSummaries);
  const comparisonTotals = comparisonDeviceSummaries ? sumTotals(comparisonDeviceSummaries) : null;

  const comparisonSummary = comparisonTotals
    ? {
        cost: {
          current: primaryTotals.cost,
          previous: comparisonTotals.cost,
          difference: primaryTotals.cost - comparisonTotals.cost,
          percentDifference: comparisonTotals.cost > 0
            ? ((primaryTotals.cost - comparisonTotals.cost) / comparisonTotals.cost) * 100
            : 0,
        },
        gas: {
          current: primaryTotals.gas,
          previous: comparisonTotals.gas,
          difference: primaryTotals.gas - comparisonTotals.gas,
          percentDifference: comparisonTotals.gas > 0
            ? ((primaryTotals.gas - comparisonTotals.gas) / comparisonTotals.gas) * 100
            : 0,
        },
        energy: {
          current: primaryTotals.energy,
          previous: comparisonTotals.energy,
          difference: primaryTotals.energy - comparisonTotals.energy,
          percentDifference: comparisonTotals.energy > 0
            ? ((primaryTotals.energy - comparisonTotals.energy) / comparisonTotals.energy) * 100
            : 0,
        },
      }
    : null;

  const aggregateForChart = (summaries: BreakdownBucketSummary[]) =>
    summaries.map((summary) => ({
      label: summary.label,
      cost: summary.totals.cost,
      gas: summary.totals.gas,
      energy: summary.totals.energy,
      readings: summary.totals.readings,
    }));

  const primaryEndInclusive = new Date(primaryRange.end.getTime() - 1);
  const comparisonEndInclusive = comparisonRange ? new Date(comparisonRange.end.getTime() - 1) : null;

  const effectiveGasPrice = primaryTotals.gas > 0 ? primaryTotals.cost / primaryTotals.gas : DEFAULT_GAS_PRICE;

  res.status(200).json({
    byPeriodOfDay: aggregateForChart(primaryPeriodSummaries),
    byDayOfWeek: aggregateForChart(primaryDaySummaries),
    byHour: aggregateForChart(primaryHourSummaries),
    byDevice: aggregateForChart(primaryDeviceSummaries),
    primary: {
      range: {
        start: primaryRange.start.toISOString(),
        end: primaryEndInclusive.toISOString(),
        startDisplay: toDateOnly(primaryRange.start),
        endDisplay: toDateOnly(primaryEndInclusive),
      },
      deviceIds: primaryDeviceIds,
      totals: primaryTotals,
      periodOfDay: primaryPeriodSummaries,
      dayOfWeek: primaryDaySummaries,
      hourOfDay: primaryHourSummaries,
      devices: primaryDeviceSummaries,
    },
    comparison: comparisonRange
      ? {
          mode: effectiveComparisonMode,
          range: {
            start: comparisonRange.start.toISOString(),
            end: comparisonEndInclusive ? comparisonEndInclusive.toISOString() : undefined,
            startDisplay: toDateOnly(comparisonRange.start),
            endDisplay: comparisonEndInclusive ? toDateOnly(comparisonEndInclusive) : undefined,
          },
          deviceIds: (effectiveComparisonDeviceIds ?? primaryDeviceIds),
          totals: comparisonTotals,
          periodOfDay: comparisonPeriodSummaries,
          dayOfWeek: comparisonDaySummaries,
          hourOfDay: comparisonHourSummaries,
          devices: comparisonDeviceSummaries,
        }
      : null,
    comparisonSummary,
    gasPrice: effectiveGasPrice,
    options: {
      presetPeriods: [7, 30, 90],
      supportsCustomRange: true,
      supportsDeviceSelection: true,
      comparisonModes: ['year_over_year', 'previous_period', 'custom_range', 'custom_device', 'none'],
    },
  });
});

/**
 * Calcula métricas de eficiência
 * 
 * Retorna indicadores como eficiência energética, custo por m² (se disponível),
 * e economia potencial.
 */
export const getEfficiencyMetrics = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user;
  
  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  const defaultDeviceId = await getUserDeviceIdOrDefault(user.userId);
  const parsedDeviceIds = parseNumericList(req.query.deviceId as string | string[] | undefined) ?? [];
  if (parsedDeviceIds.length === 0) {
    parsedDeviceIds.push(defaultDeviceId);
  }
  const primaryDeviceIds = Array.from(new Set(parsedDeviceIds));

  const comparisonDeviceIdsRaw = parseNumericList(req.query.comparisonDeviceId as string | string[] | undefined);
  const comparisonDeviceIds =
    comparisonDeviceIdsRaw && comparisonDeviceIdsRaw.length > 0 ? Array.from(new Set(comparisonDeviceIdsRaw)) : null;

  const now = new Date();
  const startDateParam = parseDateParam(req.query.startDate as string | string[] | undefined);
  const endDateParam = parseDateParam(req.query.endDate as string | string[] | undefined);

  let primaryRange: Range;
  if (startDateParam && endDateParam) {
    primaryRange = {
      start: startOfDay(startDateParam),
      end: endOfDayExclusive(endDateParam),
    };
  } else {
    const start = startOfDay(new Date(now.getFullYear(), now.getMonth(), 1));
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);
    primaryRange = { start, end };
  }

  const comparisonModeParam = determineComparisonMode(req.query.comparisonMode as string | string[] | undefined);
  let comparisonRange = determineComparisonRange(
    comparisonModeParam,
    primaryRange,
    req.query.comparisonStart as string | string[] | undefined,
    req.query.comparisonEnd as string | string[] | undefined
  );
  let effectiveComparisonMode: ComparisonMode = comparisonModeParam;
  const effectiveComparisonDeviceIds = comparisonDeviceIds && comparisonDeviceIds.length > 0 ? comparisonDeviceIds : null;
  if (!comparisonRange && effectiveComparisonDeviceIds) {
    comparisonRange = {
      start: new Date(primaryRange.start),
      end: new Date(primaryRange.end),
    };
    effectiveComparisonMode = 'custom_device';
  }
  if (comparisonModeParam === 'custom_range' && !comparisonRange) {
    effectiveComparisonMode = 'none';
  }

  const primaryMetrics = await computeEfficiencyMetricsForRange(primaryDeviceIds, primaryRange);

  let comparisonMetrics: EfficiencyRangeMetrics | null = null;
  if (comparisonRange) {
    const comparisonDevices = effectiveComparisonDeviceIds ?? primaryDeviceIds;
    comparisonMetrics = await computeEfficiencyMetricsForRange(comparisonDevices, comparisonRange);
  }

  const efficiencyChange = comparisonMetrics && comparisonMetrics.efficiency > 0
    ? ((primaryMetrics.efficiency - comparisonMetrics.efficiency) / comparisonMetrics.efficiency) * 100
    : 0;

  const potentialSavingsAmount =
    primaryMetrics.projectedCostBasedOnAverage > primaryMetrics.projectedCostBasedOnCurrent
      ? primaryMetrics.projectedCostBasedOnAverage - primaryMetrics.projectedCostBasedOnCurrent
      : 0;

  let trend: 'up' | 'down' | 'stable' = 'stable';
  if (comparisonMetrics && comparisonMetrics.averageDailyCostCurrent > 0) {
    const dailyCostChange =
      ((primaryMetrics.averageDailyCostCurrent - comparisonMetrics.averageDailyCostCurrent) /
        comparisonMetrics.averageDailyCostCurrent) *
      100;
    if (dailyCostChange > 5) trend = 'up';
    else if (dailyCostChange < -5) trend = 'down';
  }

  const primaryEndInclusive = new Date(primaryRange.end.getTime() - 1);
  const comparisonEndInclusive = comparisonRange ? new Date(comparisonRange.end.getTime() - 1) : null;

  res.status(200).json({
    efficiency: {
      current: primaryMetrics.efficiency,
      previous: comparisonMetrics ? comparisonMetrics.efficiency : 0,
      change: efficiencyChange,
      unit: 'kWh/m³',
    },
    potentialSavings: {
      amount: potentialSavingsAmount,
      projectedCost: primaryMetrics.projectedCostBasedOnCurrent,
      baselineCost: primaryMetrics.projectedCostBasedOnAverage,
      currentCost: primaryMetrics.totals.cost,
    },
    trend,
    primary: {
      range: {
        start: primaryRange.start.toISOString(),
        end: primaryEndInclusive.toISOString(),
        startDisplay: toDateOnly(primaryRange.start),
        endDisplay: toDateOnly(primaryEndInclusive),
      },
      deviceIds: primaryDeviceIds,
      totals: primaryMetrics.totals,
      efficiency: primaryMetrics.efficiency,
      daysWithData: primaryMetrics.daysWithData,
      totalDays: primaryMetrics.totalDays,
      averageDailyCost: primaryMetrics.averageDailyCostCurrent,
      projectedCostBasedOnCurrent: primaryMetrics.projectedCostBasedOnCurrent,
      projectedCostBasedOnAverage: primaryMetrics.projectedCostBasedOnAverage,
      baselineAverageDailyCost: primaryMetrics.baselineAverageDailyCost,
      gasPriceWeighted: primaryMetrics.gasPriceWeighted,
    },
    comparison: comparisonMetrics
      ? {
          mode: effectiveComparisonMode,
          range: {
            start: comparisonRange!.start.toISOString(),
            end: comparisonEndInclusive ? comparisonEndInclusive.toISOString() : undefined,
            startDisplay: toDateOnly(comparisonRange!.start),
            endDisplay: comparisonEndInclusive ? toDateOnly(comparisonEndInclusive) : undefined,
          },
          deviceIds: (effectiveComparisonDeviceIds ?? primaryDeviceIds),
          totals: comparisonMetrics.totals,
          efficiency: comparisonMetrics.efficiency,
          daysWithData: comparisonMetrics.daysWithData,
          totalDays: comparisonMetrics.totalDays,
          averageDailyCost: comparisonMetrics.averageDailyCostCurrent,
          projectedCostBasedOnCurrent: comparisonMetrics.projectedCostBasedOnCurrent,
          projectedCostBasedOnAverage: comparisonMetrics.projectedCostBasedOnAverage,
          baselineAverageDailyCost: comparisonMetrics.baselineAverageDailyCost,
          gasPriceWeighted: comparisonMetrics.gasPriceWeighted,
        }
      : null,
    currentMonth: {
      cost: primaryMetrics.totals.cost,
      gas: primaryMetrics.totals.gas,
      energy: primaryMetrics.totals.energy,
    },
    sameMonthLastYear:
      comparisonMetrics && effectiveComparisonMode === 'year_over_year'
        ? {
            cost: comparisonMetrics.totals.cost,
            gas: comparisonMetrics.totals.gas,
            energy: comparisonMetrics.totals.energy,
          }
        : null,
    options: {
      supportsCustomRange: true,
      supportsDeviceSelection: true,
      comparisonModes: ['year_over_year', 'previous_period', 'custom_range', 'custom_device', 'none'],
    },
  });
});
