import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Loader2,
  AlertCircle,
  RefreshCw,
  Accessibility,
  Home,
  Users,
  Hammer,
  Building2,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { fetchApartamentos, updateApartamento } from '@/lib/apartamentosService';
import type { Apartamento, OcupacaoStats } from '@/types/apartamento';
import { calcularOcupacao } from '@/types/apartamento';
import ApartamentoDetailModal from '@/components/ApartamentoDetailModal';
import type { ToastKind } from '@/components/Toast';

type FiltroStatus = 'Todos' | 'Morando' | 'Vazio' | 'Reforma' | 'Mobilidade';

const FILTROS: FiltroStatus[] = ['Todos', 'Morando', 'Vazio', 'Reforma', 'Mobilidade'];

function groupByAndar(apartamentos: Apartamento[]): Map<number, Apartamento[]> {
  const map = new Map<number, Apartamento[]>();
  for (const a of apartamentos) {
    if (!map.has(a.andar)) map.set(a.andar, []);
    map.get(a.andar)!.push(a);
  }
  return map;
}

function ApartamentoCell({
  apt,
  dim,
  onClick,
}: {
  apt: Apartamento;
  dim: boolean;
  onClick: () => void;
}) {
  const styles: Record<string, string> = {
    Vazio: 'bg-slate-100 text-slate-500 ring-slate-200 hover:bg-slate-200',
    Morando: 'bg-emerald-500 text-white ring-emerald-600 hover:bg-emerald-600 shadow-sm',
    Reforma: 'bg-amber-400 text-white ring-amber-500 hover:bg-amber-500 shadow-sm',
  };
  const key = apt.status;

  return (
    <button
      onClick={onClick}
      className={`relative flex items-center justify-center rounded-lg ring-1 transition-all px-2 py-2.5 text-sm font-bold ${styles[key]} ${dim ? 'opacity-25' : ''}`}
      title={`Apt ${apt.numero} · ${apt.torre} · ${apt.status}${apt.mobilidade_reduzida ? ' · Mobilidade reduzida' : ''}`}
    >
      {apt.numero}
      {apt.mobilidade_reduzida && (
        <Accessibility
          size={11}
          className="absolute top-0.5 right-0.5 text-sky-600 bg-white/90 rounded-full p-0.5"
        />
      )}
    </button>
  );
}

function TorreGrid({
  torre,
  apartamentos,
  dimMap,
  onSelect,
}: {
  torre: 'Acqua' | 'Natura';
  apartamentos: Apartamento[];
  dimMap: Map<string, boolean>;
  onSelect: (a: Apartamento) => void;
}) {
  const sorted = useMemo(() => {
    const byAndar = groupByAndar(apartamentos.filter((a) => a.torre === torre));
    const andares = Array.from(byAndar.keys()).sort((a, b) => b - a);
    return andares.map((andar) => ({
      andar,
      apts: byAndar.get(andar)!.sort((a, b) => a.numero.localeCompare(b.numero)),
    }));
  }, [apartamentos, torre]);

  return (
    <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <Building2 size={20} className="text-slate-700" />
        <h3 className="text-base font-bold text-slate-800">Torre {torre}</h3>
        <span className="text-xs text-slate-400 ml-auto">{sorted.length} andares</span>
      </div>
      <div className="space-y-1.5">
        {sorted.map(({ andar, apts }) => (
          <div key={andar} className="flex items-center gap-2">
            <span className="w-7 text-right text-xs font-medium text-slate-400 tabular-nums flex-shrink-0">
              {andar}º
            </span>
            <div className="grid grid-cols-4 gap-1.5 flex-1">
              {apts.map((a) => (
                <ApartamentoCell key={a.id} apt={a} dim={dimMap.get(a.id) ?? false} onClick={() => onSelect(a)} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  iconBg,
  iconColor,
  ring,
}: {
  icon: typeof Home;
  label: string;
  value: string;
  sub?: string;
  iconBg: string;
  iconColor: string;
  ring: string;
}) {
  return (
    <div className={`bg-white rounded-2xl p-4 sm:p-5 shadow-sm ring-1 ${ring} hover:shadow-md transition-shadow`}>
      <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl ${iconBg} flex items-center justify-center`}>
        <Icon size={20} className={iconColor} />
      </div>
      <p className="mt-3 text-2xl sm:text-3xl font-bold text-slate-800 tabular-nums">{value}</p>
      <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5 leading-tight">{label}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

function OcupacaoBar({ percentual, label }: { percentual: number; label: string }) {
  return (
    <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-slate-600">{label}</span>
        <span className="text-lg font-bold text-slate-800 tabular-nums">{percentual}%</span>
      </div>
      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-500"
          style={{ width: `${percentual}%` }}
        />
      </div>
    </div>
  );
}

export default function PainelOcupacaoView({
  onToast,
}: {
  onToast: (kind: ToastKind, message: string) => void;
}) {
  const [apartamentos, setApartamentos] = useState<Apartamento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<FiltroStatus>('Todos');
  const [modalApt, setModalApt] = useState<Apartamento | null>(null);

  const jaCarregou = useRef(false);

  const carregar = useCallback(async () => {
    if (!jaCarregou.current) setCarregando(true);
    setErroCarga(null);
    try {
      const data = await fetchApartamentos();
      setApartamentos(data);
      jaCarregou.current = true;
    } catch (err) {
      setErroCarga(
        err instanceof Error ? err.message : 'Não foi possível carregar os apartamentos.'
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();

    const channel = supabase
      .channel('apartamentos-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'apartamentos' },
        () => carregar()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [carregar]);

  const stats: OcupacaoStats = useMemo(() => calcularOcupacao(apartamentos), [apartamentos]);

  const dimMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const a of apartamentos) {
      let dim = false;
      if (filtro === 'Mobilidade') {
        dim = !a.mobilidade_reduzida;
      } else if (filtro !== 'Todos') {
        dim = a.status !== filtro;
      }
      map.set(a.id, dim);
    }
    return map;
  }, [apartamentos, filtro]);

  const handleSave = async (id: string, data: {
    status: Apartamento['status'];
    mobilidade_reduzida: boolean;
    observacoes: string | null;
  }) => {
    await updateApartamento(id, data);
    onToast('success', 'Apartamento atualizado com sucesso.');
    setModalApt(null);
    await carregar();
  };

  if (carregando) {
    return (
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-12 text-center">
        <Loader2 size={28} className="mx-auto text-sky-500 animate-spin mb-3" />
        <p className="text-sm text-slate-500">Carregando apartamentos...</p>
      </div>
    );
  }

  if (erroCarga) {
    return (
      <div className="bg-white rounded-2xl ring-1 ring-red-200 p-8 text-center">
        <AlertCircle size={28} className="mx-auto text-red-500 mb-3" />
        <p className="text-sm font-medium text-red-700 mb-1">
          Não foi possível carregar os apartamentos
        </p>
        <p className="text-xs text-red-500 mb-4">{erroCarga}</p>
        <button
          onClick={carregar}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors"
        >
          <RefreshCw size={16} />
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          icon={Home}
          label="Total de apartamentos"
          value={String(stats.total)}
          iconBg="bg-slate-100"
          iconColor="text-slate-600"
          ring="ring-slate-200"
        />
        <StatCard
          icon={Users}
          label="Morando"
          value={String(stats.morando)}
          sub={`${stats.percentualOcupacao}% de ocupação`}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
          ring="ring-emerald-200"
        />
        <StatCard
          icon={Hammer}
          label="Vazio + Reforma"
          value={String(stats.vazio + stats.reforma)}
          sub={`${stats.vazio} vazios · ${stats.reforma} reforma`}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
          ring="ring-amber-200"
        />
        <StatCard
          icon={Accessibility}
          label="Mobilidade reduzida"
          value={String(stats.mobilidade)}
          sub="Precisam de atenção"
          iconBg="bg-sky-50"
          iconColor="text-sky-600"
          ring="ring-sky-200"
        />
      </div>

      {/* Ocupação bars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        <OcupacaoBar percentual={stats.percentualOcupacao} label="Ocupação geral" />
        <OcupacaoBar
          percentual={stats.percentualAcqua}
          label={`Torre Acqua (${stats.acquaMorando}/${stats.acquaTotal})`}
        />
        <OcupacaoBar
          percentual={stats.percentualNatura}
          label={`Torre Natura (${stats.naturaMorando}/${stats.naturaTotal})`}
        />
      </div>

      {/* Legend + Filters */}
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="font-medium text-slate-600">Legenda:</span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-emerald-500" />
              Morando
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-slate-100 ring-1 ring-slate-200" />
              Vazio
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-amber-400" />
              Reforma
            </span>
            <span className="flex items-center gap-1.5">
              <Accessibility size={14} className="text-sky-600" />
              Mobilidade reduzida
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {FILTROS.map((f) => (
              <button
                key={f}
                onClick={() => setFiltro(f)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  filtro === f
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-sm text-slate-500 px-1">
        Clique em um apartamento para editar seu status e observações.
      </p>

      {/* Towers grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
        <TorreGrid
          torre="Acqua"
          apartamentos={apartamentos}
          dimMap={dimMap}
          onSelect={(a) => setModalApt(a)}
        />
        <TorreGrid
          torre="Natura"
          apartamentos={apartamentos}
          dimMap={dimMap}
          onSelect={(a) => setModalApt(a)}
        />
      </div>

      <ApartamentoDetailModal
        open={modalApt !== null}
        apartamento={modalApt}
        onClose={() => setModalApt(null)}
        onSave={handleSave}
      />
    </div>
  );
}
