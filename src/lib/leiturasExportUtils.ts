import { imprimirHtml } from '@/lib/imprimirHtml';
import type { LeituraDiaria } from '@/types/leituraDiaria';
import {
  calcularConsumoDiario, calcularConsumoMensal, filtrarConsumoPorMes, formatarMes, formatarMesLongo, formatarData,
} from '@/types/leituraDiaria';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function exportarPDFLeituras(leituras: LeituraDiaria[], filtroMes: string | null): boolean {
  // calcula com todo o histórico e só então filtra o mês (consumo do dia 1 depende do mês anterior)
  const consumoDiario = filtrarConsumoPorMes(calcularConsumoDiario(leituras), filtroMes);
  const consumoMensal = calcularConsumoMensal(consumoDiario);
  const tituloPeriodo = filtroMes ? formatarMesLongo(filtroMes) : 'Período completo';

  const totais = consumoMensal.reduce(
    (acc, m) => ({ agua: acc.agua + m.agua, gas: acc.gas + m.gas }),
    { agua: 0, gas: 0 }
  );

  // Monthly bars chart
  const maxVal = Math.max(1, ...consumoMensal.map((m) => Math.max(m.agua, m.gas)));
  const niceMax = Math.ceil(maxVal / 5) * 5;
  const barsHTML = consumoMensal.map((m) => {
    const hAgua = (m.agua / niceMax) * 100;
    const hGas = (m.gas / niceMax) * 100;
    return `<div class="bar-group">
      <div class="bar" style="height:${hAgua}%;background:#0ea5e9;width:16px;"><span class="bar-value">${m.agua.toFixed(1)}</span></div>
      <div class="bar" style="height:${hGas}%;background:#f59e0b;width:16px;"><span class="bar-value">${m.gas.toFixed(1)}</span></div>
      <span class="bar-label">${formatarMes(m.anoMes)}</span>
    </div>`;
  }).join('');

  const mensalRows = [...consumoMensal].reverse().map((m) => `
    <tr>
      <td>${escapeHtml(formatarMes(m.anoMes))}</td>
      <td style="text-align:right">${m.agua.toFixed(1)} m³</td>
      <td style="text-align:right">${m.gas.toFixed(1)} m³</td>
    </tr>`).join('');

  const diarioRows = [...consumoDiario].reverse().slice(0, filtroMes ? 500 : 60).map((d) => `
    <tr>
      <td>${escapeHtml(formatarData(d.data))}</td>
      <td style="text-align:right">${d.agua === null ? '—' : d.agua.toFixed(1) + ' m³'}</td>
      <td style="text-align:right">${d.gasTotal === null ? '—' : d.gasTotal.toFixed(1) + ' m³'}</td>
    </tr>`).join('');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Relatório de Leituras — Reserva Alta Vista</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; padding: 32px; }
  .header { border-bottom: 3px solid #0284c7; padding-bottom: 16px; margin-bottom: 24px; }
  .header h1 { font-size: 22px; color: #0c4a6e; }
  .header .subtitle { font-size: 14px; color: #64748b; margin-top: 2px; }
  .header .date { font-size: 12px; color: #94a3b8; margin-top: 8px; }
  .summary { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; max-width: 400px; margin-bottom: 24px; }
  .stat { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; text-align: center; }
  .stat .value { font-size: 22px; font-weight: 700; color: #0c4a6e; }
  .stat .label { font-size: 11px; color: #64748b; margin-top: 4px; }
  .chart-section { margin-bottom: 28px; }
  .chart-title { font-size: 15px; color: #0c4a6e; margin-bottom: 12px; }
  .bars { display: flex; align-items: flex-end; gap: 8px; height: 200px; border-bottom: 1px solid #e2e8f0; border-left: 1px solid #e2e8f0; padding: 0 4px; overflow-x: auto; }
  .bar-group { flex: 1; display: flex; align-items: flex-end; justify-content: center; gap: 3px; height: 100%; position: relative; min-width: 40px; }
  .bar { border-radius: 3px 3px 0 0; position: relative; }
  .bar-label { position: absolute; bottom: -20px; left: 50%; transform: translateX(-50%); font-size: 9px; color: #64748b; white-space: nowrap; }
  .bar-value { position: absolute; top: -14px; left: 50%; transform: translateX(-50%); font-size: 8px; color: #475569; font-weight: 600; white-space: nowrap; }
  .chart-legend { display: flex; gap: 20px; margin-top: 28px; font-size: 12px; color: #64748b; }
  h2 { font-size: 15px; color: #0c4a6e; margin: 24px 0 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th { background: #f1f5f9; text-align: left; padding: 8px; border-bottom: 2px solid #e2e8f0; font-weight: 600; color: #475569; }
  td { padding: 7px 8px; border-bottom: 1px solid #f1f5f9; }
  tr:nth-child(even) td { background: #f8fafc; }
  .footer { margin-top: 32px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 12px; }
  @media print { body { padding: 16px; } }
</style>
</head>
<body>
  <div class="header">
    <h1>Reserva Alta Vista</h1>
    <div class="subtitle">Relatório de Leituras — Água e Gás</div>
    <div class="period" style="font-size:13px;color:#0c4a6e;font-weight:600;margin-top:6px;">${escapeHtml(tituloPeriodo)}</div>
    <div class="date">Gerado em ${new Date().toLocaleString('pt-BR')}</div>
  </div>
  <div class="summary">
    <div class="stat"><div class="value">${totais.agua.toFixed(1)} m³</div><div class="label">Consumo total de água</div></div>
    <div class="stat"><div class="value">${totais.gas.toFixed(1)} m³</div><div class="label">Consumo total de gás</div></div>
  </div>
  <div class="chart-section">
    <div class="chart-title">Consumo mensal (m³)</div>
    <div class="bars">${barsHTML || '<p style="font-size:12px;color:#94a3b8;">Sem dados.</p>'}</div>
    <div class="chart-legend">
      <span><span style="display:inline-block;width:10px;height:10px;background:#0ea5e9;border-radius:2px;margin-right:4px;"></span>Água (m³)</span>
      <span><span style="display:inline-block;width:10px;height:10px;background:#f59e0b;border-radius:2px;margin-right:4px;"></span>Gás (m³)</span>
    </div>
  </div>
  <h2>Resumo mensal (${consumoMensal.length} meses)</h2>
  <table>
    <thead><tr><th>Mês</th><th style="text-align:right">Água (m³)</th><th style="text-align:right">Gás (m³)</th></tr></thead>
    <tbody>${mensalRows}</tbody>
  </table>
  <h2>Consumo diário${filtroMes ? ' — ' + escapeHtml(formatarMesLongo(filtroMes)) : ' (últimos 60 dias com leitura)'}</h2>
  <table>
    <thead><tr><th>Data</th><th style="text-align:right">Água (m³)</th><th style="text-align:right">Gás (m³)</th></tr></thead>
    <tbody>${diarioRows}</tbody>
  </table>
  <div class="footer">Reserva Alta Vista — Leitura Água e Gás</div>
</body></html>`;

  return imprimirHtml(html);
}
