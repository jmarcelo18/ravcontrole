import { useMemo, useState } from 'react';
import { X, FileText, FileSpreadsheet, Printer } from 'lucide-react';
import type { Tarefa, Prioridade, Status } from '@/types/tarefa';
import { PRIORIDADES, STATUS_LIST } from '@/types/tarefa';
import { calcularStats, type DashboardStats } from '@/lib/tarefasService';
import { PrioridadeBadge, StatusBadge } from './Badges';
import { exportarExcel, exportarPDF } from '@/lib/exportUtils';
import GraficoFinalizadas from './GraficoFinalizadas';
import { useModalA11y } from '@/lib/useModalA11y';

interface RelatorioModalProps {
  open: boolean;
  tarefas: Tarefa[];
  onClose: () => void;
  onToast: (kind: 'success' | 'error' | 'info', message: string) => void;
}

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

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-slate-50 rounded-xl p-3 text-center ring-1 ring-slate-200">
      <p className="text-2xl font-bold text-slate-800 tabular-nums">{value}</p>
      <p className="text-xs text-slate-500 mt-0.5">{label}</p>
    </div>
  );
}

export default function RelatorioModal({
  open,
  tarefas,
  onClose,
  onToast,
}: RelatorioModalProps) {
  const [filtroStatus, setFiltroStatus] = useState<Status | 'Todos'>('Todos');
  const [filtroPrioridade, setFiltroPrioridade] = useState<Prioridade | 'Todas'>('Todas');

  const tarefasFiltradas = useMemo(() => {
    return tarefas.filter((t) => {
      const matchStatus = filtroStatus === 'Todos' || t.status === filtroStatus;
      const matchPrioridade =
        filtroPrioridade === 'Todas' || t.prioridade === filtroPrioridade;
      return matchStatus && matchPrioridade;
    });
  }, [tarefas, filtroStatus, filtroPrioridade]);

  const stats: DashboardStats = useMemo(
    () => calcularStats(tarefasFiltradas),
    [tarefasFiltradas]
  );

  useModalA11y(open, onClose);
  if (!open) return null;

  const handleExcel = () => {
    try {
      exportarExcel(tarefasFiltradas, stats);
      onToast('success', 'Relatório exportado para Excel.');
    } catch {
      onToast('error', 'Falha ao exportar para Excel.');
    }
  };

  const handlePDF = () => {
    try {
      const ok = exportarPDF(tarefasFiltradas, stats);
      if (ok) {
        onToast('info', 'Na janela de impressão, escolha "Salvar como PDF".');
      } else {
        onToast('error', 'Não foi possível abrir a impressão. Tente novamente.');
      }
    } catch {
      onToast('error', 'Falha ao gerar o PDF.');
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="modal-title" className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-[fadeIn_0.15s_ease-out]">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col animate-[scaleIn_0.18s_ease-out]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center">
              <FileText size={20} className="text-sky-600" />
            </div>
            <div>
              <h2 id="modal-title" className="text-lg font-semibold text-slate-800">Relatório de Tarefas</h2>
              <p className="text-xs text-slate-500">
                Gerado em {new Date().toLocaleString('pt-BR')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg p-1.5 transition-colors"
            aria-label="Fechar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap gap-4 flex-shrink-0">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value as Status | 'Todos')}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none bg-white"
            >
              <option value="Todos">Todos</option>
              {STATUS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Prioridade</label>
            <select
              value={filtroPrioridade}
              onChange={(e) =>
                setFiltroPrioridade(e.target.value as Prioridade | 'Todas')
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none bg-white"
            >
              <option value="Todas">Todas</option>
              {PRIORIDADES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-5 flex-1">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-5">
            <StatBox label="Total" value={stats.total} />
            <StatBox label="Pendentes" value={stats.pendentes} />
            <StatBox label="Em andamento" value={stats.emAndamento} />
            <StatBox label="Aguardando" value={stats.aguardando} />
            <StatBox label="Finalizadas" value={stats.finalizadas} />
            <StatBox label="Urgentes" value={stats.urgentes} />
          </div>

          {/* Completion chart */}
          <GraficoFinalizadas stats={stats} />

          {tarefasFiltradas.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-12">
              Nenhuma tarefa no relatório.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg ring-1 ring-slate-200">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-3 py-2.5 text-left font-semibold text-slate-600">ID</th>
                    <th className="px-3 py-2.5 text-left font-semibold text-slate-600">
                      Descrição
                    </th>
                    <th className="px-3 py-2.5 text-left font-semibold text-slate-600">
                      Responsável
                    </th>
                    <th className="px-3 py-2.5 text-left font-semibold text-slate-600">Data</th>
                    <th className="px-3 py-2.5 text-left font-semibold text-slate-600">
                      Prioridade
                    </th>
                    <th className="px-3 py-2.5 text-left font-semibold text-slate-600">Status</th>
                    <th className="px-3 py-2.5 text-left font-semibold text-slate-600">
                      Finalizada em
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tarefasFiltradas.map((t) => (
                    <tr key={t.id}>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-400">
                        {shortId(t.id)}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 max-w-xs">
                        <p className="line-clamp-2 leading-snug">{t.descricao}</p>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap text-xs">
                        {t.responsavel ? t.responsavel : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                        {formatDate(t.data_cadastro)}
                      </td>
                      <td className="px-3 py-2.5">
                        <PrioridadeBadge prioridade={t.prioridade} />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 text-xs whitespace-nowrap">
                        {formatDateTime(t.data_finalizacao)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 flex-shrink-0">
          <p className="text-sm text-slate-500">
            {tarefasFiltradas.length}{' '}
            {tarefasFiltradas.length === 1 ? 'tarefa' : 'tarefas'}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExcel}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
            >
              <FileSpreadsheet size={18} />
              Exportar Excel
            </button>
            <button
              onClick={handlePDF}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 transition-colors shadow-sm"
            >
              <Printer size={18} />
              Exportar PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
