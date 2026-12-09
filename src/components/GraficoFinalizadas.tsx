import { CheckCircle2 } from 'lucide-react';
import type { DashboardStats } from '@/lib/tarefasService';

interface GraficoFinalizadasProps {
  stats: DashboardStats;
}

export default function GraficoFinalizadas({ stats }: GraficoFinalizadasProps) {
  const { total, finalizadas } = stats;
  const pct = total > 0 ? Math.round((finalizadas / total) * 100) : 0;
  const restante = 100 - pct;

  return (
    <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
          <CheckCircle2 size={18} className="text-emerald-600" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-800">
            Tarefas Finalizadas
          </h3>
          <p className="text-xs text-slate-500">
            {finalizadas} de {total} tarefas concluídas
          </p>
        </div>
      </div>

      {/* Donut chart */}
      <div className="flex items-center gap-5">
        <div className="relative w-28 h-28 flex-shrink-0">
          <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
            <circle
              cx="18"
              cy="18"
              r="15.9155"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="3.5"
            />
            <circle
              cx="18"
              cy="18"
              r="15.9155"
              fill="none"
              stroke="url(#gradFinalizadas)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={`${pct} ${restante}`}
              style={{ transition: 'stroke-dasharray 0.6s ease-out' }}
            />
            <defs>
              <linearGradient id="gradFinalizadas" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xl font-bold text-slate-800 tabular-nums">
              {pct}%
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 min-w-0">
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-600 font-medium">Finalizadas</span>
              <span className="text-emerald-600 font-semibold tabular-nums">
                {finalizadas}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-700 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-600 font-medium">Em aberto</span>
              <span className="text-slate-500 font-semibold tabular-nums">
                {total - finalizadas}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-slate-300 to-slate-400 transition-all duration-700 ease-out"
                style={{ width: `${restante}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
