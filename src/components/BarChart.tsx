interface BarChartProps {
  labels: string[];
  series: { label: string; values: number[]; color: string }[];
  unit: string;
  height?: number;
}

export default function BarChart({ labels, series, unit, height = 240 }: BarChartProps) {
  const maxVal = Math.max(1, ...series.flatMap((s) => s.values));
  const niceMax = Math.ceil(maxVal / 5) * 5;
  const ticks = [0, niceMax * 0.25, niceMax * 0.5, niceMax * 0.75, niceMax];

  return (
    <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-5 shadow-sm">
      <div className="flex items-center gap-4 mb-4 flex-wrap">
        {series.map((s) => (
          <span key={s.label} className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <div className="relative" style={{ height }}>
        <div className="absolute left-0 top-0 bottom-10 w-12 flex flex-col justify-between text-[10px] text-slate-400 tabular-nums text-right pr-2">
          {ticks.map((t, i) => (
            <span key={i}>{Math.round(t)}</span>
          ))}
        </div>
        <div className="absolute left-12 right-0 top-0 bottom-10">
          <div className="absolute inset-0 flex flex-col justify-between">
            {ticks.map((_, i) => (
              <div key={i} className="border-t border-slate-100" />
            ))}
          </div>
          <div className="absolute inset-0 flex items-end">
            {labels.map((label, i) => (
              <div key={i} className="flex-1 flex items-end justify-center gap-1 h-full">
                {series.map((s, si) => {
                  const val = s.values[i] ?? 0;
                  const pct = (val / niceMax) * 100;
                  return (
                    <div
                      key={si}
                      className="relative rounded-t-sm transition-all duration-700 ease-out group"
                      style={{
                        height: `${pct}%`,
                        width: `${Math.floor(70 / series.length)}%`,
                        backgroundColor: s.color,
                        minWidth: '6px',
                      }}
                      title={`${s.label}: ${val.toFixed(1)} ${unit}`}
                    >
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-semibold text-slate-600 tabular-nums opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {val.toFixed(1)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="absolute left-12 right-0 bottom-0 h-8 flex items-start">
          {labels.map((label, i) => (
            <div key={i} className="flex-1 text-center text-[10px] text-slate-500 font-medium truncate px-0.5">
              {label}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-400 text-center">Valores em {unit}</p>
    </div>
  );
}
