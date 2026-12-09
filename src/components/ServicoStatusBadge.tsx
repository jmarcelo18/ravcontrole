type ServicoStatus = 'em_dia' | 'atencao' | 'vencido';

interface ServicoStatusBadgeProps {
  status: ServicoStatus;
}

const LABELS: Record<ServicoStatus, string> = {
  em_dia: 'Em dia',
  atencao: 'Atenção',
  vencido: 'Vencido',
};

const STYLES: Record<ServicoStatus, string> = {
  em_dia: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  atencao: 'bg-amber-100 text-amber-700 ring-amber-200',
  vencido: 'bg-red-100 text-red-700 ring-red-200',
};

export function ServicoStatusBadge({ status }: ServicoStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STYLES[status]}`}
    >
      {LABELS[status]}
    </span>
  );
}
