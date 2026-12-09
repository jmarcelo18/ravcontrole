import type { Prioridade, Status } from '@/types/tarefa';

export function PrioridadeBadge({ prioridade }: { prioridade: Prioridade }) {
  const styles: Record<Prioridade, string> = {
    Baixa: 'bg-slate-100 text-slate-600 ring-slate-200',
    Média: 'bg-amber-100 text-amber-700 ring-amber-200',
    Alta: 'bg-orange-100 text-orange-700 ring-orange-200',
    Urgente: 'bg-red-100 text-red-700 ring-red-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[prioridade]}`}
    >
      {prioridade}
    </span>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const styles: Record<Status, string> = {
    Pendente: 'bg-slate-100 text-slate-600 ring-slate-200',
    'Em andamento': 'bg-sky-100 text-sky-700 ring-sky-200',
    'Aguardando aprovação': 'bg-violet-100 text-violet-700 ring-violet-200',
    Finalizado: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[status]}`}
    >
      {status}
    </span>
  );
}
