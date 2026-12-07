import { formatDateTime } from '../../../shared/format';
import { displayDay } from '../../dashboard/services/dashboard-model';
import type { Report } from './report-model';

const dailySeries = [
  { key: 'minimum', label: 'Mínimo', color: '#0072C6' },
  { key: 'median', label: 'Mediana', color: '#B45309' },
  { key: 'maximum', label: 'Máximo', color: '#DC2626' },
] as const;

function dailyGlucoseCharts(report: Report): string {
  const chunks: Report['dailyGlucose'][] = [];
  for (let index = 0; index < report.dailyGlucose.length; index += 8) {
    chunks.push(report.dailyGlucose.slice(index, index + 8));
  }
  return chunks.map((days, chartIndex) => {
    const values = days.flatMap((day) => [day.minimum, day.median, day.maximum]);
    const low = Math.max(0, Math.floor((Math.min(...values) - 20) / 20) * 20);
    const high = Math.ceil((Math.max(...values) + 20) / 20) * 20;
    const x = (index: number) => 58 + index * (484 / Math.max(1, days.length - 1));
    const y = (value: number) => 20 + (high - value) * 122 / (high - low || 1);
    const grid = Array.from({ length: 5 }, (_, index) => {
      const value = high - (high - low) * index / 4;
      const yy = 20 + index * 30.5;
      const label = value >= 10_000 ? value.toExponential(1).replace('.', ',').replace('e+', 'e') : Math.round(value).toLocaleString('pt-BR');
      return `<line x1="48" y1="${yy}" x2="550" y2="${yy}" stroke="#d4e0e8" stroke-width="1"/><text x="42" y="${yy + 3}" text-anchor="end" font-size="9" fill="#4b6271">${label}</text>`;
    }).join('');
    const lines = dailySeries.map((series) => {
      const points = days.map((day, index) => `${x(index)},${y(day[series.key])}`).join(' ');
      const markers = days.map((day, index) => `<circle cx="${x(index)}" cy="${y(day[series.key])}" r="3" fill="${series.color}"/>`).join('');
      return `<polyline points="${points}" fill="none" stroke="${series.color}" stroke-width="2"/>${markers}`;
    }).join('');
    const dates = days.map((day, index) => `<text x="${x(index)}" y="160" text-anchor="middle" font-size="9" fill="#4b6271">${day.label}</text>`).join('');
    const rows = days.map((day) => `<tr><td>${day.label}</td><td>${day.minimum.toLocaleString('pt-BR')}</td><td>${day.median.toLocaleString('pt-BR')}</td><td>${day.maximum.toLocaleString('pt-BR')}</td></tr>`).join('');
    const legend = dailySeries.map((series) => `<span><i style="background:${series.color}"></i>${series.label}</span>`).join('');
    return `<section class="daily-chart"><h3>Evolução diária da glicemia${chunks.length > 1 ? ` · ${chartIndex + 1}/${chunks.length}` : ''}</h3>
<p class="chart-unit">Estatísticas diárias (mg/dL) · Datas no calendário local</p><div class="chart-legend">${legend}</div>
<svg class="daily-svg" viewBox="0 0 560 170" role="img" aria-label="Mínimo, mediana e máximo diários em mg/dL">${grid}${lines}${dates}</svg>
<table class="daily-values"><thead><tr><th>Data</th><th>Mínimo</th><th>Mediana</th><th>Máximo</th></tr></thead><tbody>${rows}</tbody></table></section>`;
  }).join('');
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
}
export function reportHtml(report: Report, name: string): string {
  const text = escapeHtml;
  const measure = (value: number | null) => value == null ? 'Sem dados' : value.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mg/dL';
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const rows = report.rows.map((row) => `<tr><td>${text(formatDateTime(row.occurredAt))}</td><td>${text(row.kind)}<br><strong>${text(row.value)}</strong></td><td>${text(row.detail)}</td><td>${text(row.notes || '—')}</td></tr>`).join('');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>GliCare - Relatório</title>
<style>
@page{size:A4;margin:16mm 12mm}*{box-sizing:border-box}body{font:10pt/1.45 Arial,sans-serif;color:#16354a;margin:0}h1{font-size:22pt;color:#15659a;margin:0 0 10px}h2{font-size:13pt;margin-top:22px}p{margin:6px 0}.meta{color:#4b6271}.metrics{border:1px solid #ccdce6;border-radius:6px;padding:12px;margin:14px 0}table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:9pt}th,td{border:1px solid #d4e0e8;padding:7px;vertical-align:top;overflow-wrap:anywhere;word-wrap:break-word}th{background:#edf5fa;text-align:left}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}td{white-space:pre-wrap}th:nth-child(1){width:21%}th:nth-child(2){width:18%}th:nth-child(3){width:28%}th:nth-child(4){width:33%}.footer{margin-top:18px;font-size:8pt;color:#546a79}h2{break-after:avoid}
</style><style>
.daily-chart{margin:18px 0;break-inside:avoid;page-break-inside:avoid}.daily-chart h3{font-size:11pt;margin:0 0 2px}.chart-unit{font-size:8pt;color:#4b6271}.chart-legend{display:flex;gap:20px;font-size:8pt;margin:5px 0}.chart-legend span{display:inline-flex;align-items:center;gap:4px}.chart-legend i{display:inline-block;width:9px;height:9px;border-radius:5px}.daily-svg{width:100%;height:auto;display:block}.daily-values{font-size:8pt;margin-top:4px}.daily-values th,.daily-values td{padding:3px 6px}.daily-values th:first-child{width:40%}.daily-values th:not(:first-child){width:20%}
</style></head><body><h1>GliCare | Relatório de registros</h1>
<p><strong>${text(name)}</strong></p><p>Período: ${text(displayDay(report.period.start))} a ${text(displayDay(report.period.end))}</p>
<p class="meta">Dados consultados em ${text(new Date(report.generatedAt).toLocaleString('pt-BR'))} | Fuso: ${text(zone)}</p>
<div class="metrics"><strong>Resumo do período</strong><br>Medições: ${report.summary.measurements} | Aplicações: ${report.summary.applications}<br>Média: ${text(measure(report.summary.mean))} | Mínimo: ${text(measure(report.summary.min))} | Máximo: ${text(measure(report.summary.max))}</div>
${dailyGlucoseCharts(report)}
<h2>Glicemias e aplicações de insulina</h2>
${report.rows.length ? `<table><thead><tr><th>Data e hora</th><th>Registro</th><th>Detalhes</th><th>Observações</th></tr></thead><tbody>${rows}</tbody></table>` : '<p>Nenhum registro no período selecionado.</p>'}
<p class="footer">Dados registrados pelo usuário. Classificação de glicemia recebida da API. Resumo descritivo; não contém recomendações de tratamento. Os horários seguem o fuso informado acima.</p>
</body></html>`;
}
