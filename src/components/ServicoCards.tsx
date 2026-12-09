import { CalendarClock, CheckCircle2, AlertTriangle, Flame } from 'lucide-react';

interface ServicoCardsProps {
  total: number;
  emDia: number;
  atencao: number;
  vencidos: number;
}

interface CardConfig {
  key: string;
  label: string;
  value: number;
  icon: typeof CalendarClock;
  iconBg: string;
  iconColor: string;
  ring: string;
}

export default function ServicoCards({ total, emDia, atencao, vencidos }: ServicoCardsProps) {
  const cards: CardConfig[] = [
    {
      key: 'total',
      label: 'Total de serviços',
      value: total,
      icon: CalendarClock,
      iconBg: 'bg-slate-100',
      iconColor: 'text-slate-600',
      ring: 'ring-slate-200',
    },
    {
      key: 'emdia',
      label: 'Em dia',
      value: emDia,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      ring: 'ring-emerald-200',
    },
    {
      key: 'atencao',
      label: 'Atenção (até 30 dias)',
      value: atencao,
      icon: AlertTriangle,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
      ring: 'ring-amber-200',
    },
    {
      key: 'vencidos',
      label: 'Vencidos',
      value: vencidos,
      icon: Flame,
      iconBg: 'bg-red-50',
      iconColor: 'text-red-600',
      ring: 'ring-red-200',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.key}
            className={`bg-white rounded-2xl p-4 sm:p-5 shadow-sm ring-1 ${c.ring} hover:shadow-md transition-shadow`}
          >
            <div
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl ${c.iconBg} flex items-center justify-center`}
            >
              <Icon size={20} className={c.iconColor} />
            </div>
            <p className="mt-3 text-2xl sm:text-3xl font-bold text-slate-800 tabular-nums">
              {c.value}
            </p>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5 leading-tight">
              {c.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}
