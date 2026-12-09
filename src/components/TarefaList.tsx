import {
  Pencil,
  Trash2,
  CheckCircle2,
  ArrowRightCircle,
  PlayCircle,
  Clock,
  ChevronDown,
} from 'lucide-react';
import type { Tarefa, Status } from '@/types/tarefa';
import { STATUS_LIST } from '@/types/tarefa';
import { PrioridadeBadge, StatusBadge } from './Badges';

interface TarefaListProps {
  tarefas: Tarefa[];
  onEdit: (t: Tarefa) => void;
  onDelete: (t: Tarefa) => void;
  onStatusChange: (t: Tarefa, status: Status) => void;
}

function formatDate(iso: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR');
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', {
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

function nextStatus(status: Status): Status | null {
  if (status === 'Pendente') return 'Em andamento';
  if (status === 'Em andamento') return 'Aguardando aprovação';
  if (status === 'Aguardando aprovação') return 'Finalizado';
  return null;
}

function NextIcon({ status }: { status: Status }) {
  if (status === 'Em andamento') return <PlayCircle size={18} />;
  if (status === 'Aguardando aprovação') return <Clock size={18} />;
  return <ArrowRightCircle size={18} />;
}

export default function TarefaList({
  tarefas,
  onEdit,
  onDelete,
  onStatusChange,
}: TarefaListProps) {
  if (tarefas.length === 0) {
    return (
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-12 text-center">
        <p className="text-slate-400 text-sm">
          Nenhuma tarefa encontrada com os filtros atuais.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden lg:block bg-white rounded-2xl ring-1 ring-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th className="px-4 py-3 text-left font-semibold text-slate-600 w-24">ID</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Descrição</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 w-36">Responsável</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 w-28">Data</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 w-28">Prioridade</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 w-36">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 w-40">Finalizada em</th>
                <th className="px-4 py-3 text-right font-semibold text-slate-600 w-48">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tarefas.map((t) => {
                const next = nextStatus(t.status);
                return (
                  <tr key={t.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-slate-400">
                      {shortId(t.id)}
                    </td>
                    <td className="px-4 py-3 text-slate-700 max-w-md">
                      <p className="line-clamp-2 leading-snug">{t.descricao}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap text-xs">
                      {t.responsavel ? (
                        <span className="text-slate-700">{t.responsavel}</span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {formatDate(t.data_cadastro)}
                    </td>
                    <td className="px-4 py-3">
                      <PrioridadeBadge prioridade={t.prioridade} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                      {formatDateTime(t.data_finalizacao)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {next && (
                          <button
                            onClick={() => onStatusChange(t, next)}
                            title={`Avançar para "${next}"`}
                            className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 transition-colors"
                          >
                            <NextIcon status={next} />
                          </button>
                        )}
                        {t.status !== 'Finalizado' && (
                          <button
                            onClick={() => onStatusChange(t, 'Finalizado')}
                            title="Finalizar"
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                          >
                            <CheckCircle2 size={18} />
                          </button>
                        )}
                        <div className="relative group">
                          <button
                            title="Alterar status"
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                          >
                            <ChevronDown size={18} />
                          </button>
                          <div className="absolute right-0 top-full mt-1 hidden group-hover:flex flex-col bg-white rounded-lg shadow-lg ring-1 ring-slate-200 py-1 z-10 min-w-[180px]">
                            {STATUS_LIST.map((s) => (
                              <button
                                key={s}
                                onClick={() => onStatusChange(t, s)}
                                className={`text-left px-3 py-1.5 text-xs hover:bg-slate-50 transition-colors ${
                                  s === t.status ? 'font-semibold text-sky-600' : 'text-slate-600'
                                }`}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          onClick={() => onEdit(t)}
                          title="Editar"
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
                        >
                          <Pencil size={18} />
                        </button>
                        <button
                          onClick={() => onDelete(t)}
                          title="Excluir"
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="lg:hidden space-y-3">
        {tarefas.map((t) => {
          const next = nextStatus(t.status);
          return (
            <div
              key={t.id}
              className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-mono text-xs text-slate-400">{shortId(t.id)}</span>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  <PrioridadeBadge prioridade={t.prioridade} />
                  <StatusBadge status={t.status} />
                </div>
              </div>
              <p className="text-sm text-slate-700 leading-snug mb-2">{t.descricao}</p>
              {t.responsavel && (
                <p className="text-xs text-slate-500 mb-2">
                  <span className="text-slate-400">Responsável: </span>
                  {t.responsavel}
                </p>
              )}
              <div className="flex items-center gap-4 text-xs text-slate-500 mb-3">
                <span>
                  <span className="text-slate-400">Cadastro: </span>
                  {formatDate(t.data_cadastro)}
                </span>
                {t.data_finalizacao && (
                  <span>
                    <span className="text-slate-400">Finalizada: </span>
                    {formatDateTime(t.data_finalizacao)}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                {next && (
                  <button
                    onClick={() => onStatusChange(t, next)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 transition-colors"
                  >
                    <NextIcon status={next} />
                    {next}
                  </button>
                )}
                {t.status !== 'Finalizado' && (
                  <button
                    onClick={() => onStatusChange(t, 'Finalizado')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                  >
                    <CheckCircle2 size={15} />
                    Finalizar
                  </button>
                )}
                <button
                  onClick={() => onEdit(t)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 transition-colors"
                >
                  <Pencil size={15} />
                  Editar
                </button>
                <button
                  onClick={() => onDelete(t)}
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
