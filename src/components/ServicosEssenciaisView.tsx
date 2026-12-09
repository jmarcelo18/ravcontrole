import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import {
  fetchServicos,
  createServico,
  updateServico,
  deleteServico,
} from '@/lib/servicosService';
import type {
  ServicoEssencial,
  ServicoEssencialInput,
  ServicoCalculado,
} from '@/types/servicoEssencial';
import { enriquecerServico } from '@/types/servicoEssencial';
import ServicoCards from '@/components/ServicoCards';
import ServicoList from '@/components/ServicoList';
import ServicoFormModal from '@/components/ServicoFormModal';
import ConfirmDialog from '@/components/ConfirmDialog';
import type { ToastKind } from '@/components/Toast';

type FiltroServico = 'Todos' | 'Em dia' | 'Atenção' | 'Vencidos';

const FILTROS: FiltroServico[] = ['Todos', 'Em dia', 'Atenção', 'Vencidos'];

function todayISO(): string {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

export default function ServicosEssenciaisView({
  onToast,
}: {
  onToast: (kind: ToastKind, message: string) => void;
}) {
  const [servicos, setServicos] = useState<ServicoEssencial[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  const [filtro, setFiltro] = useState<FiltroServico>('Todos');
  const [busca, setBusca] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [servicoEditando, setServicoEditando] = useState<ServicoEssencial | null>(null);

  const [confirmDel, setConfirmDel] = useState<ServicoEssencial | null>(null);

  const jaCarregou = useRef(false);

  const carregar = useCallback(async () => {
    if (!jaCarregou.current) setCarregando(true);
    setErroCarga(null);
    try {
      const data = await fetchServicos();
      setServicos(data);
      jaCarregou.current = true;
    } catch (err) {
      setErroCarga(
        err instanceof Error ? err.message : 'Não foi possível carregar os serviços.'
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();

    const channel = supabase
      .channel('servicos-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'servicos_essenciais' },
        () => carregar()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [carregar]);

  const servicosCalculados = useMemo(
    () => servicos.map(enriquecerServico),
    [servicos]
  );

  const stats = useMemo(() => {
    const emDia = servicosCalculados.filter((s) => s.status === 'em_dia').length;
    const atencao = servicosCalculados.filter((s) => s.status === 'atencao').length;
    const vencidos = servicosCalculados.filter((s) => s.status === 'vencido').length;
    return { total: servicosCalculados.length, emDia, atencao, vencidos };
  }, [servicosCalculados]);

  const servicosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return servicosCalculados
      .filter((s) => {
        const matchBusca =
          !termo ||
          s.tipo_servico.toLowerCase().includes(termo) ||
          (s.responsavel?.toLowerCase().includes(termo) ?? false);
        let matchFiltro = true;
        switch (filtro) {
          case 'Em dia':
            matchFiltro = s.status === 'em_dia';
            break;
          case 'Atenção':
            matchFiltro = s.status === 'atencao';
            break;
          case 'Vencidos':
            matchFiltro = s.status === 'vencido';
            break;
          case 'Todos':
          default:
            matchFiltro = true;
        }
        return matchBusca && matchFiltro;
      })
      .sort((a, b) => a.dias_restantes - b.dias_restantes);
  }, [servicosCalculados, filtro, busca]);

  const handleNovoServico = () => {
    setServicoEditando(null);
    setModalOpen(true);
  };

  const handleEditar = (s: ServicoCalculado) => {
    setServicoEditando(s);
    setModalOpen(true);
  };

  const handleSalvar = async (data: ServicoEssencialInput) => {
    if (servicoEditando) {
      await updateServico(servicoEditando.id, data);
      onToast('success', 'Serviço atualizado com sucesso.');
    } else {
      await createServico(data);
      onToast('success', 'Serviço cadastrado com sucesso.');
    }
    setModalOpen(false);
    await carregar();
  };

  const handleRegistrarVisita = async (s: ServicoCalculado) => {
    try {
      await updateServico(s.id, { ultima_visita: todayISO() });
      onToast('success', 'Visita registrada. Próxima visita recalculada.');
      await carregar();
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'Falha ao registrar a visita.'
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDel) return;
    try {
      await deleteServico(confirmDel.id);
      onToast('success', 'Serviço excluído com sucesso.');
      await carregar();
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'Falha ao excluir o serviço.'
      );
    } finally {
      setConfirmDel(null);
    }
  };

  return (
    <div className="space-y-6">
      <ServicoCards
        total={stats.total}
        emDia={stats.emDia}
        atencao={stats.atencao}
        vencidos={stats.vencidos}
      />

      {/* Filters + search */}
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 shadow-sm">
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Pesquisar serviço..."
              className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition"
            />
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

      {/* Action bar */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {servicosFiltrados.length}{' '}
          {servicosFiltrados.length === 1 ? 'serviço' : 'serviços'}
          {filtro !== 'Todos' && ` · ${filtro}`}
        </p>
        <button
          onClick={handleNovoServico}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 transition-colors shadow-sm"
        >
          <Plus size={18} />
          <span className="hidden sm:inline">Novo serviço</span>
          <span className="sm:hidden">Novo</span>
        </button>
      </div>

      {/* Loading / error / list */}
      {carregando ? (
        <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-12 text-center">
          <Loader2 size={28} className="mx-auto text-sky-500 animate-spin mb-3" />
          <p className="text-sm text-slate-500">Carregando serviços...</p>
        </div>
      ) : erroCarga ? (
        <div className="bg-white rounded-2xl ring-1 ring-red-200 p-8 text-center">
          <AlertCircle size={28} className="mx-auto text-red-500 mb-3" />
          <p className="text-sm font-medium text-red-700 mb-1">
            Não foi possível carregar os serviços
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
      ) : (
        <ServicoList
          servicos={servicosFiltrados}
          onEdit={handleEditar}
          onDelete={(s) => setConfirmDel(s)}
          onRegistarVisita={handleRegistrarVisita}
        />
      )}

      <ServicoFormModal
        open={modalOpen}
        servicoEditando={servicoEditando}
        onClose={() => setModalOpen(false)}
        onSave={handleSalvar}
      />

      <ConfirmDialog
        open={confirmDel !== null}
        title="Excluir serviço"
        message="Tem certeza que deseja excluir este serviço essencial? Esta ação não pode ser desfeita."
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDel(null)}
      />
    </div>
  );
}
