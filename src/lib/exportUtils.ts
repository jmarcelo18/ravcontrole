import { imprimirHtml } from '@/lib/imprimirHtml';
import type { Tarefa } from '@/types/tarefa';
import type { DashboardStats } from './tarefasService';

function formatDate(iso: string): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('pt-BR');
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function shortId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportarExcel(tarefas: Tarefa[], stats: DashboardStats): void {
  const sep = ';';
  const esc = (v: string | number): string => {
    const s = String(v ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };

  const pctFinalizadas =
    stats.total > 0 ? ((stats.finalizadas / stats.total) * 100).toFixed(1) : '0.0';

  const rows: (string | number)[][] = [
    ['Relatório de Tarefas — Reserva Alta Vista'],
    ['Gerado em', new Date().toLocaleString('pt-BR')],
    [],
    ['RESUMO'],
    ['Total de tarefas', stats.total],
    ['Pendentes', stats.pendentes],
    ['Em andamento', stats.emAndamento],
    ['Aguardando aprovação', stats.aguardando],
    ['Finalizadas', stats.finalizadas],
    ['Urgentes', stats.urgentes],
    ['% Finalizadas', `${pctFinalizadas}%`],
    [],
    ['TAREFAS'],
    [
      'ID',
      'Descrição',
      'Responsável',
      'Data de Cadastro',
      'Prioridade',
      'Status',
      'Data de Finalização',
    ],
  ];

  tarefas.forEach((t) => {
    rows.push([
      shortId(t.id),
      t.descricao,
      t.responsavel ?? '',
      formatDate(t.data_cadastro),
      t.prioridade,
      t.status,
      formatDateTime(t.data_finalizacao),
    ]);
  });

  const csv = rows.map((r) => r.map(esc).join(sep)).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `relatorio-tarefas-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportarPDF(tarefas: Tarefa[], stats: DashboardStats): boolean {
  const pctFinalizadas =
    stats.total > 0 ? ((stats.finalizadas / stats.total) * 100).toFixed(1) : '0.0';

  const rowsHtml = tarefas
    .map(
      (t) => `
      <tr>
        <td>${shortId(t.id)}</td>
        <td>${escapeHtml(t.descricao)}</td>
        <td>${escapeHtml(t.responsavel ?? '')}</td>
        <td>${formatDate(t.data_cadastro)}</td>
        <td>${t.prioridade}</td>
        <td>${t.status}</td>
        <td>${formatDateTime(t.data_finalizacao)}</td>
      </tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Relatório de Tarefas — Reserva Alta Vista</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; padding: 32px; }
  .header { border-bottom: 3px solid #0284c7; padding-bottom: 16px; margin-bottom: 24px; }
  .header h1 { font-size: 22px; color: #0c4a6e; }
  .header .subtitle { font-size: 14px; color: #64748b; margin-top: 2px; }
  .header .date { font-size: 12px; color: #94a3b8; margin-top: 8px; }
  .summary { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; margin-bottom: 20px; }
  .stat { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; text-align: center; }
  .stat .value { font-size: 24px; font-weight: 700; color: #0c4a6e; }
  .stat .label { font-size: 11px; color: #64748b; margin-top: 4px; }
  .chart-section { margin-bottom: 28px; }
  .chart-title { font-size: 15px; color: #0c4a6e; margin-bottom: 12px; }
  .progress-wrap { background: #e2e8f0; border-radius: 999px; height: 28px; overflow: hidden; position: relative; }
  .progress-bar { height: 100%; background: linear-gradient(90deg, #10b981, #059669); border-radius: 999px; display: flex; align-items: center; justify-content: flex-end; padding-right: 10px; color: #fff; font-size: 12px; font-weight: 700; min-width: 36px; }
  .chart-legend { display: flex; gap: 20px; margin-top: 10px; font-size: 12px; color: #64748b; }
  h2 { font-size: 15px; color: #0c4a6e; margin-bottom: 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th { background: #f1f5f9; text-align: left; padding: 8px 8px; border-bottom: 2px solid #e2e8f0; font-weight: 600; color: #475569; }
  td { padding: 7px 8px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
  tr:nth-child(even) td { background: #f8fafc; }
  .footer { margin-top: 32px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 12px; }
  @media print { body { padding: 16px; } }
</style>
</head>
<body>
  <div class="header">
    <h1>Reserva Alta Vista</h1>
    <div class="subtitle">Relatório de Tarefas</div>
    <div class="date">Gerado em ${new Date().toLocaleString('pt-BR')}</div>
  </div>
  <div class="summary">
    <div class="stat"><div class="value">${stats.total}</div><div class="label">Total</div></div>
    <div class="stat"><div class="value">${stats.pendentes}</div><div class="label">Pendentes</div></div>
    <div class="stat"><div class="value">${stats.emAndamento}</div><div class="label">Em andamento</div></div>
    <div class="stat"><div class="value">${stats.aguardando}</div><div class="label">Aguardando</div></div>
    <div class="stat"><div class="value">${stats.finalizadas}</div><div class="label">Finalizadas</div></div>
    <div class="stat"><div class="value">${stats.urgentes}</div><div class="label">Urgentes</div></div>
  </div>
  <div class="chart-section">
    <div class="chart-title">Percentual de Tarefas Finalizadas</div>
    <div class="progress-wrap">
      <div class="progress-bar" style="width:${Math.max(Number(pctFinalizadas), 4)}%">${pctFinalizadas}%</div>
    </div>
    <div class="chart-legend">
      <span>Finalizadas: ${stats.finalizadas} de ${stats.total}</span>
    </div>
  </div>
  <h2>Tarefas (${tarefas.length})</h2>
  <table>
    <thead>
      <tr>
        <th>ID</th><th>Descrição</th><th>Responsável</th><th>Data Cadastro</th><th>Prioridade</th><th>Status</th><th>Finalizada em</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="footer">Reserva Alta Vista — Controle de Tarefas</div>
</body>
</html>`;

  return imprimirHtml(html);
}
