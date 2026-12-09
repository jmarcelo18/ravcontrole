import {
  Pencil,
  Trash2,
  CalendarClock,
  CalendarCheck,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import type { ServicoCalculado } from '@/types/servicoEssencial';
import { ServicoStatusBadge } from './ServicoStatusBadge';

interface ServicoListProps {
  servicos: ServicoCalculado[];
  onEdit: (s: ServicoCalculado) => void;
  onDelete: (s: ServicoCalculado) => void;
  onRegistarVisita: (s: ServicoCalculado) => void;
}

function formatDateBR(iso: string): string {
  if (!iso) return '-';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('pt-BR');
}

function shortId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

export default function ServicoList({
  servicos,
  onEdit,
  onDelete,
  onRegistarVisita,
}: ServicoListProps) {
  if (servicos.length === 0) {
    return (
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-12 text-center">
        <p className="text-slate-400 text-sm">
          Nenhum serviço essencial cadastrado ainda.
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
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Tipo de serviço</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 w-32">Periodicidade</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 w-32">Responsável</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 w-28">Última visita</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 w-28">Próxima visita</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600 w-32">Dias restantes</th>
                <th className="px-4 py-3 text-right font-semibold text-slate-600 w-44">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {servicos.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-slate-400">
                    {shortId(s.id)}
                  </td>
                  <td className="px-4 py-3 text-slate-700 max-w-xs">
                    <p className="line-clamp-2 leading-snug font-medium">{s.tipo_servico}</p>
                    {s.observacoes && (
                      <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{s.observacoes}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap text-xs">
                    {s.periodicidade_dias} dias
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap text-xs">
                    {s.responsavel ? (
                      <span className="text-slate-700">{s.responsavel}</span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {formatDateBR(s.ultima_visita)}
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {formatDateBR(s.proxima_visita)}
                  </td>
                  <td className="px-4 py-3">
                    <DiasRestantesBadge servico={s} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => onRegistarVisita(s)}
                        title="Registrar visita (atualizar última visita para hoje)"
                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                      >
                        <RotateCcw size={18} />
                      </button>
                      <button
                        onClick={() => onEdit(s)}
                        title="Editar"
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        onClick={() => onDelete(s)}
                        title="Excluir"
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="lg:hidden space-y-3">
        {servicos.map((s) => (
          <div
            key={s.id}
            className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className="font-mono text-xs text-slate-400">{shortId(s.id)}</span>
              <ServicoStatusBadge status={s.status} />
            </div>
            <p className="text-sm font-medium text-slate-700 leading-snug mb-1">{s.tipo_servico}</p>
            {s.responsavel && (
              <p className="text-xs text-slate-500 mb-2">
                <span className="text-slate-400">Responsável: </span>
                {s.responsavel}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 mb-3">
              <div className="flex items-center gap-1.5">
                <CalendarCheck size={14} className="text-slate-400" />
                <span>Última: {formatDateBR(s.ultima_visita)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CalendarClock size={14} className="text-slate-400" />
                <span>Próxima: {formatDateBR(s.proxima_visita)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Repeat text={s.periodicidade_dias + ' dias'} />
              </div>
              <DiasRestantesBadge servico={s} />
            </div>
            {s.observacoes && (
              <p className="text-xs text-slate-400 mb-3 line-clamp-2">{s.observacoes}</p>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => onRegistarVisita(s)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
              >
                <RotateCcw size={15} />
                Registrar visita
              </button>
              <button
                onClick={() => onEdit(s)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <Pencil size={15} />
                Editar
              </button>
              <button
                onClick={() => onDelete(s)}
                className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Repeat({ text }: { text: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400">
        <path d="m17 2 4 4-4 4" />
        <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
        <path d="m7 22-4-4 4-4" />
        <path d="M21 13v1a4 4 0 0 1-4 4H3" />
      </svg>
      {text}
    </span>
  );
}

function DiasRestantesBadge({ servico }: { servico: ServicoCalculado }) {
  if (servico.status === 'vencido') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset bg-red-100 text-red-700 ring-red-200">
        <AlertTriangle size={13} />
        {Math.abs(servico.dias_restantes)} {Math.abs(servico.dias_restantes) === 1 ? 'dia' : 'dias'} de atraso
      </span>
    );
  }
  if (servico.status === 'atencao') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset bg-amber-100 text-amber-700 ring-amber-200">
        <AlertTriangle size={13} />
        {servico.dias_restantes} {servico.dias_restantes === 1 ? 'dia' : 'dias'} restantes
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset bg-emerald-100 text-emerald-700 ring-emerald-200">
      <CheckCircle2 size={13} />
      {servico.dias_restantes} dias restantes
    </span>
  );
}
