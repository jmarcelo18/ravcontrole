import {
  ClipboardList,
  CircleDashed,
  Loader2,
  CheckCircle2,
  Flame,
  Clock,
} from 'lucide-react';
import type { DashboardStats } from '@/lib/tarefasService';

interface DashboardCardsProps {
  stats: DashboardStats;
}

interface CardConfig {
  key: string;
  label: string;
  value: number;
  icon: typeof ClipboardList;
  iconBg: string;
  iconColor: string;
  ring: string;
}

export default function DashboardCards({ stats }: DashboardCardsProps) {
  const cards: CardConfig[] = [
    {
      key: 'total',
      label: 'Total de tarefas',
      value: stats.total,
      icon: ClipboardList,
      iconBg: 'bg-slate-100',
      iconColor: 'text-slate-600',
      ring: 'ring-slate-200',
    },
    {
      key: 'pendentes',
      label: 'Pendentes',
      value: stats.pendentes,
      icon: CircleDashed,
      iconBg: 'bg-slate-100',
      iconColor: 'text-slate-500',
      ring: 'ring-slate-200',
    },
    {
      key: 'andamento',
      label: 'Em andamento',
      value: stats.emAndamento,
      icon: Loader2,
      iconBg: 'bg-sky-50',
      iconColor: 'text-sky-600',
      ring: 'ring-sky-200',
    },
    {
      key: 'aguardando',
      label: 'Aguardando aprovação',
      value: stats.aguardando,
      icon: Clock,
      iconBg: 'bg-violet-50',
      iconColor: 'text-violet-600',
      ring: 'ring-violet-200',
    },
    {
      key: 'finalizadas',
      label: 'Finalizadas',
      value: stats.finalizadas,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      ring: 'ring-emerald-200',
    },
    {
      key: 'urgentes',
      label: 'Urgentes',
      value: stats.urgentes,
      icon: Flame,
      iconBg: 'bg-red-50',
      iconColor: 'text-red-600',
      ring: 'ring-red-200',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.key}
            className={`bg-white rounded-2xl p-4 sm:p-5 shadow-sm ring-1 ${c.ring} hover:shadow-md transition-shadow`}
          >
            <div className="flex items-center justify-between">
              <div
                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl ${c.iconBg} flex items-center justify-center`}
              >
                <Icon
                  size={20}
                  className={`${c.iconColor} ${c.key === 'andamento' ? 'animate-spin-slow' : ''}`}
                />
              </div>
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
