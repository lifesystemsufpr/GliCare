import { formatNumber, glucoseStatusLabels, type GlucoseStatus } from '../../../shared/format';
import { aggregateDailyGlucose, periodDays, type DailyGlucoseStatistics, type DashboardSummary, type Period } from '../../dashboard/services/dashboard-model';
import { momentLabels, type ApiMoment } from '../../glucose/services/glucose-contract';
import { siteLabels, type ApiSite } from '../../insulin/services/insulin-contract';

// Resposta de GET /reports/records: glicemias e insulinas juntas, da mais
// recente para a mais antiga.
export type ApiRecord = {
  type: 'GLYCEMIA' | 'INSULIN';
  id: string;
  dateTime: string;
  glycemia: { valor: number; momento: ApiMoment; status: GlucoseStatus; observacao: string | null } | null;
  insulin: { tipo: string; doseUi: number; localAplicacao: ApiSite | null; observacao: string | null } | null;
};
export type ReportRow = {
  id: string; kind: 'Glicemia' | 'Insulina'; occurredAt: string; value: string; detail: string; notes: string;
};
export type ReportRowGroup = { date: Date; rows: ReportRow[] };
export type ReportSummary = {
  measurements: number; applications: number; mean: number | null; min: number | null; max: number | null;
};
export type Report = {
  period: Period; generatedAt: string; summary: ReportSummary; rows: ReportRow[];
  /** Estatísticas diárias reutilizadas do mesmo modelo do Dashboard, em mg/dL. */
  dailyGlucose: DailyGlucoseStatistics[];
};

function localDayKey(value: string): number {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new Error('A API retornou um histórico inválido.');
  return date.getFullYear() * 10_000 + (date.getMonth() + 1) * 100 + date.getDate();
}

/** Groups rows by the device's local calendar day, keeping source order within each day. */
export function groupReportRowsByLocalDay(rows: ReportRow[]): ReportRowGroup[] {
  const groups = new Map<number, ReportRowGroup>();
  for (const row of rows) {
    const key = localDayKey(row.occurredAt);
    let group = groups.get(key);
    if (!group) {
      const timestamp = new Date(row.occurredAt);
      group = { date: new Date(timestamp.getFullYear(), timestamp.getMonth(), timestamp.getDate()), rows: [] };
      groups.set(key, group);
    }
    group.rows.push(row);
  }
  return [...groups.entries()].sort(([left], [right]) => right - left).map(([, group]) => group);
}

function invalid(): never {
  throw new Error('A API retornou um histórico inválido.');
}

function toRow(record: ApiRecord): ReportRow {
  if (!record || typeof record.id !== 'string' || !Number.isFinite(new Date(record.dateTime).getTime())) invalid();
  if (record.type === 'GLYCEMIA' && record.glycemia) {
    const g = record.glycemia;
    if (!Number.isFinite(g.valor) || g.valor <= 0 || !glucoseStatusLabels[g.status]) invalid();
    return {
      id: 'glucose:' + record.id, kind: 'Glicemia', occurredAt: record.dateTime,
      value: `${formatNumber(g.valor)} mg/dL`,
      detail: `${momentLabels[g.momento] ?? g.momento} · ${glucoseStatusLabels[g.status]}`,
      notes: g.observacao ?? '',
    };
  }
  if (record.type === 'INSULIN' && record.insulin) {
    const i = record.insulin;
    if (!Number.isFinite(i.doseUi) || i.doseUi <= 0) invalid();
    return {
      id: 'insulin:' + record.id, kind: 'Insulina', occurredAt: record.dateTime,
      value: `${formatNumber(i.doseUi)} UI`,
      detail: `${i.tipo} · ${i.localAplicacao ? siteLabels[i.localAplicacao] ?? i.localAplicacao : 'Local não informado'}`,
      notes: i.observacao ?? '',
    };
  }
  return invalid();
}

// A lista vem da API na ordem certa; o resumo vem do Dashboard da API para o
// mesmo período. O app não recalcula nenhum dos dois.
export function buildReport(records: ApiRecord[], dashboard: DashboardSummary, period: Period, now = new Date()): Report {
  periodDays(period, now);
  if (!Array.isArray(records)) invalid();
  return {
    period: { ...period },
    generatedAt: now.toISOString(),
    summary: {
      measurements: dashboard.measurements, applications: dashboard.applications, mean: dashboard.mean,
      min: dashboard.min?.value ?? null, max: dashboard.max?.value ?? null,
    },
    rows: records.map(toRow),
    dailyGlucose: aggregateDailyGlucose(dashboard.readings),
  };
}
